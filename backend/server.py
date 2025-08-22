from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
from fastapi import HTTPException, UploadFile, File
import requests
import json


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# Medical System Models - Incremental migration
class Appointment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    doctor_id: str
    start_at: datetime
    end_at: datetime
    status: str = "scheduled"  # scheduled, completed, cancelled
    created_at: datetime = Field(default_factory=datetime.utcnow)

class MedicalRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    appointment_id: str
    created_by: str  # doctor_id
    chief_complaint: str
    assessment: str
    plan: str
    notes: Optional[str] = ""
    attachments: Optional[List[str]] = []  # URLs to uploaded files
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class MedicalRecordCreate(BaseModel):
    chief_complaint: str
    assessment: str
    plan: str
    notes: Optional[str] = ""
    attachments: Optional[List[str]] = []

class Prescription(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    appointment_id: str
    erx_id: str
    pdf_url: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class PrescriptionCreate(BaseModel):
    appointment_id: str
    prescription_data: dict

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.dict()
    status_obj = StatusCheck(**status_dict)
    _ = await db.status_checks.insert_one(status_obj.dict())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Medical Records endpoints - incremental addition
@api_router.get("/appointments/{appointment_id}")
async def get_appointment(appointment_id: str):
    appointment = await db.appointments.find_one({"id": appointment_id})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    # Remove MongoDB _id field and convert datetime to string
    if '_id' in appointment:
        del appointment['_id']
    
    # Convert datetime objects to ISO strings
    for field in ['start_at', 'end_at', 'created_at']:
        if field in appointment and isinstance(appointment[field], datetime):
            appointment[field] = appointment[field].isoformat()
    
    return appointment

@api_router.get("/medical-records/{appointment_id}")
async def get_medical_record(appointment_id: str):
    # TODO: Add proper auth check - only doctor assigned + patient + admin
    record = await db.medical_records.find_one({"appointment_id": appointment_id})
    if not record:
        return {"message": "No medical record found", "appointment_id": appointment_id}
    
    # Remove MongoDB _id field and convert datetime to string
    if '_id' in record:
        del record['_id']
    
    # Convert datetime objects to ISO strings
    for field in ['created_at', 'updated_at']:
        if field in record and isinstance(record[field], datetime):
            record[field] = record[field].isoformat()
    
    return record

@api_router.post("/medical-records/{appointment_id}")
async def create_or_update_medical_record(appointment_id: str, record_data: MedicalRecordCreate):
    # TODO: Add proper auth check - only assigned doctor can create/edit
    
    # Check if appointment exists
    appointment = await db.appointments.find_one({"id": appointment_id})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    # Check if record already exists
    existing_record = await db.medical_records.find_one({"appointment_id": appointment_id})
    
    if existing_record:
        # Update existing record
        update_data = record_data.dict()
        update_data["updated_at"] = datetime.utcnow()
        await db.medical_records.update_one(
            {"appointment_id": appointment_id},
            {"$set": update_data}
        )
        updated_record = await db.medical_records.find_one({"appointment_id": appointment_id})
        # Clean the response
        if '_id' in updated_record:
            del updated_record['_id']
        for field in ['created_at', 'updated_at']:
            if field in updated_record and isinstance(updated_record[field], datetime):
                updated_record[field] = updated_record[field].isoformat()
        return updated_record
    else:
        # Create new record
        record_dict = record_data.dict()
        current_time = datetime.utcnow()
        
        medical_record_data = {
            "id": str(uuid.uuid4()),
            "appointment_id": appointment_id,
            "created_by": appointment.get("doctor_id", "unknown"),
            "created_at": current_time,
            "updated_at": current_time,
            **record_dict
        }
        
        await db.medical_records.insert_one(medical_record_data)
        
        # Return clean response
        response_data = medical_record_data.copy()
        response_data["created_at"] = response_data["created_at"].isoformat()
        response_data["updated_at"] = response_data["updated_at"].isoformat()
        
        return response_data

@api_router.post("/prescriptions/generate")
async def generate_prescription(prescription_data: PrescriptionCreate):
    # TODO: Add proper auth check - only assigned doctor
    
    # Check if appointment exists
    appointment = await db.appointments.find_one({"id": prescription_data.appointment_id})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    # Get environment variables for ERX API
    erx_api_url = os.environ.get('ERX_API_URL', 'https://sandbox.example-erx.local/mock')
    erx_api_key = os.environ.get('ERX_API_KEY', 'TEST_KEY_ONLY_FOR_DEV')
    
    try:
        # Mock API call to external prescription service
        headers = {
            "Authorization": f"Bearer {erx_api_key}",
            "Content-Type": "application/json"
        }
        
        # Mock payload
        payload = {
            "appointment_id": prescription_data.appointment_id,
            "prescription_data": prescription_data.prescription_data
        }
        
        # Since it's a mock, we'll simulate the response
        # In real implementation, you would do: response = requests.post(erx_api_url, json=payload, headers=headers)
        mock_response = {
            "erx_id": f"ERX-{uuid.uuid4().hex[:8].upper()}",
            "pdf_url": f"https://mock-storage.example.com/prescriptions/{uuid.uuid4().hex}.pdf",
            "status": "generated"
        }
        
        # Save prescription to database
        prescription = Prescription(
            appointment_id=prescription_data.appointment_id,
            erx_id=mock_response["erx_id"],
            pdf_url=mock_response["pdf_url"]
        )
        
        await db.prescriptions.insert_one(prescription.dict())
        
        return {
            "success": True,
            "prescription": prescription.dict(),
            "message": "Prescription generated successfully"
        }
        
    except Exception as e:
        logger.error(f"Error generating prescription: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate prescription")

@api_router.post("/prescriptions/{prescription_id}/send")
async def send_prescription(prescription_id: str, method: str = "email"):
    # TODO: Add proper auth check
    prescription = await db.prescriptions.find_one({"id": prescription_id})
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    # Mock sending logic
    return {
        "success": True,
        "message": f"Prescription sent via {method}",
        "prescription_id": prescription_id
    }

# Development endpoints - Create test data
@api_router.post("/dev/create-test-appointment")
async def create_test_appointment():
    """Create a test appointment for development purposes"""
    start_time = datetime.now()
    end_time = start_time + timedelta(hours=1)
    
    appointment_id = str(uuid.uuid4())
    
    appointment_data = {
        "id": appointment_id,
        "patient_id": "patient-123",
        "doctor_id": "doctor-456",
        "start_at": start_time,
        "end_at": end_time,
        "status": "scheduled",
        "created_at": datetime.now(),
        "patient_name": "Juan Pérez"
    }
    
    await db.appointments.insert_one(appointment_data)
    
    # Return without the MongoDB _id field
    return {
        "success": True,
        "appointment": {
            "id": appointment_id,
            "patient_id": appointment_data["patient_id"],
            "doctor_id": appointment_data["doctor_id"],
            "start_at": appointment_data["start_at"].isoformat(),
            "end_at": appointment_data["end_at"].isoformat(),
            "status": appointment_data["status"],
            "patient_name": appointment_data["patient_name"]
        },
        "message": "Test appointment created",
        "url": f"/doctor/citas/{appointment_id}"
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
