from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Optional
import os
from dotenv import load_dotenv
import uuid
from datetime import datetime
import json
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from contextlib import asynccontextmanager

load_dotenv()

# Database connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DATABASE_NAME = "mediconnect"

# Global database instance
database = None
db_client = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    global database, db_client
    try:
        db_client = AsyncIOMotorClient(MONGO_URL)
        database = db_client[DATABASE_NAME]
        print(f"Connected to MongoDB: {DATABASE_NAME}")
        
        # Initialize with sample data
        await initialize_sample_data()
        print("Sample data initialized")
    except Exception as e:
        print(f"Failed to connect to MongoDB: {e}")
    
    yield
    
    # Shutdown
    if db_client:
        db_client.close()
        print("MongoDB connection closed")

# FastAPI app with lifespan
app = FastAPI(
    title="MediConnect API",
    description="A telehealth platform API for connecting patients with doctors",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer(auto_error=False)

# Pydantic models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    role: str = Field(..., pattern="^(patient|doctor)$")
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Doctor(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    specialty: str
    photo: str
    is_online: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class LoginRequest(BaseModel):
    email: str
    password: str
    role: str = Field(..., pattern="^(patient|doctor)$")

class LoginResponse(BaseModel):
    user: User
    token: str = "mock_token_123"  # In real app, use proper JWT

class DoctorStatusUpdate(BaseModel):
    is_online: bool

# Sample data initialization
async def initialize_sample_data():
    try:
        # Check if doctors collection exists and has data
        doctors_count = await database.doctors.count_documents({})
        
        if doctors_count == 0:
            sample_doctors = [
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. Sarah Wilson",
                    "email": "sarah.wilson@mediconnect.com",
                    "specialty": "Cardiologist",
                    "photo": "https://images.unsplash.com/photo-1612523138351-4643808db8f3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHw0fHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
                    "is_online": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. Michael Chen",
                    "email": "michael.chen@mediconnect.com",
                    "specialty": "Neurologist",
                    "photo": "https://images.unsplash.com/photo-1615177393114-bd2917a4f74a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
                    "is_online": False,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. Emily Rodriguez",
                    "email": "emily.rodriguez@mediconnect.com",
                    "specialty": "Pediatrician",
                    "photo": "https://images.pexels.com/photos/5214995/pexels-photo-5214995.jpeg",
                    "is_online": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. James Thompson",
                    "email": "james.thompson@mediconnect.com",
                    "specialty": "Dermatologist",
                    "photo": "https://images.unsplash.com/photo-1666887360476-7eaa054d1abd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHwzfHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
                    "is_online": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. Lisa Anderson",
                    "email": "lisa.anderson@mediconnect.com",
                    "specialty": "Psychiatrist",
                    "photo": "https://images.pexels.com/photos/4021775/pexels-photo-4021775.jpeg",
                    "is_online": False,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. Robert Kim",
                    "email": "robert.kim@mediconnect.com",
                    "specialty": "Orthopedic",
                    "photo": "https://images.unsplash.com/photo-1666887360361-d4e8487f0026?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
                    "is_online": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. Maria Garcia",
                    "email": "maria.garcia@mediconnect.com",
                    "specialty": "General Medicine",
                    "photo": "https://images.pexels.com/photos/33345143/pexels-photo-33345143.jpeg",
                    "is_online": False,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Dr. David Johnson",
                    "email": "david.johnson@mediconnect.com",
                    "specialty": "Emergency Medicine",
                    "photo": "https://images.pexels.com/photos/33345140/pexels-photo-33345140.jpeg",
                    "is_online": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            ]
            
            await database.doctors.insert_many(sample_doctors)
            print("Inserted sample doctors into database")
    except Exception as e:
        print(f"Error initializing sample data: {e}")

# API Routes

@app.get("/")
async def root():
    return {"message": "MediConnect API is running", "status": "healthy"}

@app.get("/api/health")
async def health_check():
    try:
        # Test database connection
        await database.command("ping")
        return {
            "status": "healthy",
            "database": "connected",
            "timestamp": datetime.utcnow()
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "database": "disconnected",
            "error": str(e),
            "timestamp": datetime.utcnow()
        }

@app.post("/api/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    """
    Mock login endpoint. In a real application, this would:
    1. Validate credentials against the database
    2. Generate a proper JWT token
    3. Return user information
    """
    try:
        # For demo purposes, create a mock user based on login data
        mock_user = User(
            name=f"{'Dr. ' if login_data.role == 'doctor' else ''}Mock User",
            email=login_data.email,
            role=login_data.role
        )
        
        return LoginResponse(
            user=mock_user,
            token="mock_token_123"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Login failed: {str(e)}"
        )

@app.get("/api/doctors", response_model=List[dict])
async def get_doctors(search: Optional[str] = None):
    """Get all doctors with optional search functionality"""
    try:
        query = {}
        
        if search:
            query = {
                "$or": [
                    {"name": {"$regex": search, "$options": "i"}},
                    {"specialty": {"$regex": search, "$options": "i"}}
                ]
            }
        
        doctors = await database.doctors.find(query).to_list(None)
        
        # Convert ObjectId to string and format for frontend
        formatted_doctors = []
        for doctor in doctors:
            formatted_doctor = {
                "id": doctor["id"],
                "name": doctor["name"],
                "email": doctor["email"],
                "specialty": doctor["specialty"],
                "photo": doctor["photo"],
                "isOnline": doctor["is_online"],
                "created_at": doctor["created_at"],
                "updated_at": doctor["updated_at"]
            }
            formatted_doctors.append(formatted_doctor)
        
        return formatted_doctors
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch doctors: {str(e)}"
        )

@app.get("/api/doctors/online", response_model=List[dict])
async def get_online_doctors():
    """Get only online doctors"""
    try:
        doctors = await database.doctors.find({"is_online": True}).to_list(None)
        
        formatted_doctors = []
        for doctor in doctors:
            formatted_doctor = {
                "id": doctor["id"],
                "name": doctor["name"],
                "email": doctor["email"],
                "specialty": doctor["specialty"],
                "photo": doctor["photo"],
                "isOnline": doctor["is_online"],
                "created_at": doctor["created_at"],
                "updated_at": doctor["updated_at"]
            }
            formatted_doctors.append(formatted_doctor)
        
        return formatted_doctors
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch online doctors: {str(e)}"
        )

@app.get("/api/doctors/{doctor_id}", response_model=dict)
async def get_doctor(doctor_id: str):
    """Get a specific doctor by ID"""
    try:
        doctor = await database.doctors.find_one({"id": doctor_id})
        
        if not doctor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Doctor not found"
            )
        
        formatted_doctor = {
            "id": doctor["id"],
            "name": doctor["name"],
            "email": doctor["email"],
            "specialty": doctor["specialty"],
            "photo": doctor["photo"],
            "isOnline": doctor["is_online"],
            "created_at": doctor["created_at"],
            "updated_at": doctor["updated_at"]
        }
        
        return formatted_doctor
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch doctor: {str(e)}"
        )

@app.put("/api/doctors/{doctor_id}/status")
async def update_doctor_status(doctor_id: str, status_update: DoctorStatusUpdate):
    """Update doctor's online/offline status"""
    try:
        result = await database.doctors.update_one(
            {"id": doctor_id},
            {
                "$set": {
                    "is_online": status_update.is_online,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Doctor not found"
            )
        
        # Get updated doctor
        doctor = await database.doctors.find_one({"id": doctor_id})
        
        formatted_doctor = {
            "id": doctor["id"],
            "name": doctor["name"],
            "email": doctor["email"],
            "specialty": doctor["specialty"],
            "photo": doctor["photo"],
            "isOnline": doctor["is_online"],
            "created_at": doctor["created_at"],
            "updated_at": doctor["updated_at"]
        }
        
        return {
            "message": f"Doctor status updated to {'online' if status_update.is_online else 'offline'}",
            "doctor": formatted_doctor
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update doctor status: {str(e)}"
        )

@app.get("/api/stats")
async def get_stats():
    """Get platform statistics"""
    try:
        total_doctors = await database.doctors.count_documents({})
        online_doctors = await database.doctors.count_documents({"is_online": True})
        offline_doctors = total_doctors - online_doctors
        
        return {
            "total_doctors": total_doctors,
            "online_doctors": online_doctors,
            "offline_doctors": offline_doctors,
            "timestamp": datetime.utcnow()
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch stats: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001, reload=True)