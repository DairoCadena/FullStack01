from fastapi import FastAPI, HTTPException, Depends, status, Request, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import os
from dotenv import load_dotenv
import uuid
from datetime import datetime, timedelta
import json
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from contextlib import asynccontextmanager
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
import base64

load_dotenv()

# Database connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DATABASE_NAME = "doc_medical_service"

# Stripe configuration
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# Global database instance
database = None
db_client = None

# Planes de suscripción definidos en el backend (seguridad)
PLANES_MEDICOS = {
    "basico": {
        "id": "basico",
        "nombre": "Plan Básico",
        "precio": 70.00,
        "moneda": "USD",
        "descripcion": "Consulta única sin compromiso",
        "video_orientaciones": 1,
        "recetas_digitales": 1,
        "tipo": "una_vez"
    },
    "premium": {
        "id": "premium", 
        "nombre": "Plan Premium",
        "precio": 39.99,
        "moneda": "USD",
        "descripcion": "Suscripción mensual con beneficios completos",
        "video_orientaciones": 3,
        "recetas_digitales": 1,
        "tipo": "suscripcion_mensual"
    }
}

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
    title="DOC MEDICAL SERVICE API",
    description="API para plataforma de telemedicina enfocada en la comunidad latina",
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
    nombre: str
    email: str
    role: str = Field(default="patient", pattern="^(patient|doctor|admin)$")
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Doctor(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nombre: str
    email: str
    especialidad: str
    foto: str
    en_linea: bool = False
    años_experiencia: int = 5
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class LoginRequest(BaseModel):
    email: str
    password: str
    nombre: str

class LoginResponse(BaseModel):
    usuario: User
    token: str = "mock_token_123"  # In real app, use proper JWT

class PagoRequest(BaseModel):
    plan_id: str
    origin_url: str

class PaymentTransaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    plan_id: str
    usuario_email: Optional[str] = None
    amount: float
    currency: str
    payment_status: str = "pending"
    status: str = "initiated"
    metadata: Dict[str, Any] = {}
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class DoctorStatusUpdate(BaseModel):
    is_online: bool

class DoctorOnboarding(BaseModel):
    license_number: str
    license_state: str
    specialty: str
    years_experience: int
    city: str
    bank_account: str
    accept_terms: bool = Field(..., description="Must accept terms and conditions")

class DoctorProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    license_number: str
    license_state: str
    specialty: str
    years_experience: int
    city: str
    available: bool = False
    verification_status: str = Field(default="pending", pattern="^(pending|approved|rejected)$")
    last_online_at: Optional[datetime] = None
    rating: float = 5.0
    profile_photo_url: Optional[str] = None
    id_document_url: Optional[str] = None
    selfie_photo_url: Optional[str] = None
    bank_account: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class VerificationUpdate(BaseModel):
    verification_status: str = Field(..., pattern="^(pending|approved|rejected)$")
    admin_notes: Optional[str] = None

class Appointment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    doctor_id: str
    patient_name: str  # For display purposes
    reason: str
    language: str = "Español"
    estimated_duration: int = 30  # minutes
    start_at: datetime
    end_at: datetime
    status: str = Field(default="pending", pattern="^(pending|accepted|in_progress|done|cancelled)$")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class AppointmentAction(BaseModel):
    action: str = Field(..., pattern="^(accept|reject)$")
    doctor_id: str

class DoctorBlock(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    doctor_id: str
    start_at: datetime
    end_at: datetime
    reason: str = "Horario bloqueado"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class BlockHorario(BaseModel):
    start_at: datetime
    end_at: datetime
    reason: str = "Horario bloqueado"

# Sample data initialization
async def initialize_sample_data():
    try:
        # Check if doctors collection exists and has data
        doctors_count = await database.doctors.count_documents({})
        
        if doctors_count == 0:
            sample_doctors = [
                {
                    "id": str(uuid.uuid4()),
                    "nombre": "Dra. María Elena Rodríguez",
                    "email": "maria.rodriguez@docmedical.com",
                    "especialidad": "Cardióloga",
                    "foto": "https://images.unsplash.com/photo-1612523138351-4643808db8f3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHw0fHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
                    "en_linea": True,
                    "años_experiencia": 15,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "nombre": "Dr. Carlos Alberto Mendoza",
                    "email": "carlos.mendoza@docmedical.com",
                    "especialidad": "Neurólogo",
                    "foto": "https://images.unsplash.com/photo-1615177393114-bd2917a4f74a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
                    "en_linea": False,
                    "años_experiencia": 12,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "nombre": "Dra. Ana Sofía García",
                    "email": "ana.garcia@docmedical.com", 
                    "especialidad": "Pediatra",
                    "foto": "https://images.pexels.com/photos/5214995/pexels-photo-5214995.jpeg",
                    "en_linea": True,
                    "años_experiencia": 8,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "nombre": "Dr. Miguel Ángel Torres",
                    "email": "miguel.torres@docmedical.com",
                    "especialidad": "Dermatólogo",
                    "foto": "https://images.unsplash.com/photo-1666887360476-7eaa054d1abd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHwzfHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
                    "en_linea": True,
                    "años_experiencia": 10,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "nombre": "Dra. Isabel Fernández",
                    "email": "isabel.fernandez@docmedical.com",
                    "especialidad": "Psiquiatra",
                    "foto": "https://images.pexels.com/photos/4021775/pexels-photo-4021775.jpeg",
                    "en_linea": False,
                    "años_experiencia": 18,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                },
                {
                    "id": str(uuid.uuid4()),
                    "nombre": "Dr. Roberto Silva",
                    "email": "roberto.silva@docmedical.com",
                    "especialidad": "Ortopedista",
                    "foto": "https://images.unsplash.com/photo-1666887360361-d4e8487f0026?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
                    "en_linea": True,
                    "años_experiencia": 14,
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
    return {"message": "DOC MEDICAL SERVICE API is running", "status": "healthy"}

@app.get("/api/health")
async def health_check():
    try:
        # Test database connection
        await database.command("ping")
        return {
            "status": "healthy",
            "database": "connected",
            "service": "DOC MEDICAL SERVICE",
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
    Mock login endpoint for DOC MEDICAL SERVICE
    """
    try:
        # Determine role based on email domain or name patterns
        role = "patient"  # default
        if "doctor" in login_data.nombre.lower() or "dr." in login_data.nombre.lower() or "dra." in login_data.nombre.lower():
            role = "doctor"
        elif "admin" in login_data.email.lower():
            role = "admin"
        
        # For demo purposes, create a mock user based on login data
        mock_user = User(
            nombre=login_data.nombre,
            email=login_data.email,
            role=role
        )
        
        return LoginResponse(
            usuario=mock_user,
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
                    {"nombre": {"$regex": search, "$options": "i"}},
                    {"especialidad": {"$regex": search, "$options": "i"}}
                ]
            }
        
        doctors = await database.doctors.find(query).to_list(None)
        
        # Convert ObjectId to string and format for frontend
        formatted_doctors = []
        for doctor in doctors:
            formatted_doctor = {
                "id": doctor["id"],
                "nombre": doctor["nombre"],
                "email": doctor["email"],
                "especialidad": doctor["especialidad"],
                "foto": doctor["foto"],
                "enLinea": doctor["en_linea"],
                "años_experiencia": doctor["años_experiencia"],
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

@app.get("/api/planes")
async def get_planes():
    """Get available medical plans"""
    return PLANES_MEDICOS

@app.post("/api/payments/checkout/session")
async def create_checkout_session(pago_request: PagoRequest):
    """Create Stripe checkout session for medical plan payment"""
    try:
        # Validate plan exists
        if pago_request.plan_id not in PLANES_MEDICOS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Plan médico no válido"
            )
        
        # Get plan details (amount from backend only - security)
        plan = PLANES_MEDICOS[pago_request.plan_id]
        amount = plan["precio"]  # Fixed amount from server
        currency = plan["moneda"].lower()
        
        # Create success and cancel URLs
        success_url = f"{pago_request.origin_url}/?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{pago_request.origin_url}/"
        
        # Metadata for tracking
        metadata = {
            "plan_id": pago_request.plan_id,
            "plan_nombre": plan["nombre"],
            "service": "doc_medical_service"
        }
        
        # Initialize Stripe checkout
        host_url = pago_request.origin_url
        webhook_url = f"{host_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        # Create checkout session request
        checkout_request = CheckoutSessionRequest(
            amount=amount,
            currency=currency,
            success_url=success_url,
            cancel_url=cancel_url,
            metadata=metadata
        )
        
        # Create session with Stripe
        session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Store transaction in database BEFORE redirect
        payment_transaction = {
            "id": str(uuid.uuid4()),
            "session_id": session.session_id,
            "plan_id": pago_request.plan_id,
            "amount": amount,
            "currency": currency,
            "payment_status": "pending",
            "status": "initiated",
            "metadata": metadata,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        await database.payment_transactions.insert_one(payment_transaction)
        
        return {
            "url": session.url,
            "session_id": session.session_id,
            "plan": plan
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create checkout session: {str(e)}"
        )

@app.get("/api/payments/checkout/status/{session_id}")
async def get_checkout_status(session_id: str):
    """Get payment status from Stripe and update database"""
    try:
        # Initialize Stripe checkout
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
        
        # Get status from Stripe
        checkout_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
        
        # Find transaction in database
        transaction = await database.payment_transactions.find_one({"session_id": session_id})
        
        if not transaction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transacción no encontrada"
            )
        
        # Update transaction status if different
        if (transaction["payment_status"] != checkout_status.payment_status or 
            transaction["status"] != checkout_status.status):
            
            await database.payment_transactions.update_one(
                {"session_id": session_id},
                {
                    "$set": {
                        "payment_status": checkout_status.payment_status,
                        "status": checkout_status.status,
                        "updated_at": datetime.utcnow()
                    }
                }
            )
        
        return {
            "session_id": session_id,
            "status": checkout_status.status,
            "payment_status": checkout_status.payment_status,
            "amount_total": checkout_status.amount_total,
            "currency": checkout_status.currency,
            "metadata": checkout_status.metadata
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get checkout status: {str(e)}"
        )

@app.post("/api/webhook/stripe")
async def handle_stripe_webhook(request: Request):
    """Handle Stripe webhook events"""
    try:
        body = await request.body()
        stripe_signature = request.headers.get("Stripe-Signature")
        
        # Initialize Stripe checkout
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
        
        # Handle webhook
        webhook_response = await stripe_checkout.handle_webhook(body, stripe_signature)
        
        # Update transaction in database based on webhook
        if webhook_response.session_id:
            await database.payment_transactions.update_one(
                {"session_id": webhook_response.session_id},
                {
                    "$set": {
                        "payment_status": webhook_response.payment_status,
                        "status": "completed" if webhook_response.payment_status == "paid" else "failed",
                        "updated_at": datetime.utcnow()
                    }
                }
            )
        
        return {"status": "success", "event_id": webhook_response.event_id}
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Webhook failed: {str(e)}"
        )

@app.post("/api/doctor/onboarding")
async def doctor_onboarding(
    license_number: str = Form(...),
    license_state: str = Form(...),
    specialty: str = Form(...),
    years_experience: int = Form(...),
    city: str = Form(...),
    bank_account: str = Form(...),
    accept_terms: bool = Form(...),
    user_id: str = Form(...),  # Should come from authenticated user
    id_document: UploadFile = File(...),
    selfie_photo: UploadFile = File(...),
    profile_photo: UploadFile = File(...)
):
    """Complete doctor onboarding process"""
    try:
        # Validate terms acceptance
        if not accept_terms:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debe aceptar los términos y condiciones"
            )
        
        # Validate file types and sizes
        allowed_types = ["image/jpeg", "image/jpg", "image/png"]
        max_size = 2 * 1024 * 1024  # 2MB
        
        files_to_validate = [
            ("id_document", id_document),
            ("selfie_photo", selfie_photo), 
            ("profile_photo", profile_photo)
        ]
        
        file_urls = {}
        
        for file_name, file in files_to_validate:
            if file.content_type not in allowed_types:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Tipo de archivo no permitido para {file_name}. Solo JPG/PNG"
                )
            
            # Read file content
            content = await file.read()
            if len(content) > max_size:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Archivo {file_name} muy grande. Máximo 2MB"
                )
            
            # For demo, we'll store as base64 (in production, use cloud storage)
            file_base64 = base64.b64encode(content).decode('utf-8')
            file_urls[f"{file_name}_url"] = f"data:{file.content_type};base64,{file_base64}"
        
        # Check if doctor profile already exists
        existing_doctor = await database.doctor_profiles.find_one({"user_id": user_id})
        
        doctor_data = {
            "user_id": user_id,
            "license_number": license_number,
            "license_state": license_state,
            "specialty": specialty,
            "years_experience": years_experience,
            "city": city,
            "available": False,
            "verification_status": "pending",
            "rating": 5.0,
            "bank_account": bank_account,
            "profile_photo_url": file_urls["profile_photo_url"],
            "id_document_url": file_urls["id_document_url"], 
            "selfie_photo_url": file_urls["selfie_photo_url"],
            "updated_at": datetime.utcnow()
        }
        
        if existing_doctor:
            # Update existing profile
            await database.doctor_profiles.update_one(
                {"user_id": user_id},
                {"$set": doctor_data}
            )
            message = "Perfil de doctor actualizado exitosamente"
        else:
            # Create new profile
            doctor_data["id"] = str(uuid.uuid4())
            doctor_data["created_at"] = datetime.utcnow()
            await database.doctor_profiles.insert_one(doctor_data)
            message = "Perfil de doctor creado exitosamente"
        
        return {
            "message": message,
            "doctor_id": doctor_data.get("id", existing_doctor.get("id") if existing_doctor else None),
            "verification_status": "pending"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error en onboarding: {str(e)}"
        )

@app.get("/api/doctor/profile/{user_id}")
async def get_doctor_profile(user_id: str):
    """Get doctor profile by user ID"""
    try:
        doctor_profile = await database.doctor_profiles.find_one({"user_id": user_id})
        
        if not doctor_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Perfil de doctor no encontrado"
            )
        
        # Remove sensitive data for response
        response_data = {
            "id": doctor_profile["id"],
            "user_id": doctor_profile["user_id"],
            "specialty": doctor_profile["specialty"],
            "years_experience": doctor_profile["years_experience"],
            "city": doctor_profile["city"],
            "available": doctor_profile["available"],
            "verification_status": doctor_profile["verification_status"],
            "rating": doctor_profile["rating"],
            "profile_photo_url": doctor_profile.get("profile_photo_url"),
            "created_at": doctor_profile["created_at"],
            "updated_at": doctor_profile["updated_at"]
        }
        
        return response_data
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error obteniendo perfil: {str(e)}"
        )

@app.patch("/api/doctor/status")
async def toggle_doctor_status(user_id: str = Form(...)):
    """Toggle doctor availability status"""
    try:
        doctor_profile = await database.doctor_profiles.find_one({"user_id": user_id})
        
        if not doctor_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Perfil de doctor no encontrado"
            )
        
        if doctor_profile["verification_status"] != "approved":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo doctores verificados pueden cambiar su disponibilidad"
            )
        
        # Toggle availability status
        new_availability = not doctor_profile["available"]
        
        update_data = {
            "available": new_availability,
            "updated_at": datetime.utcnow()
        }
        
        # Set last_online_at when going online
        if new_availability:
            update_data["last_online_at"] = datetime.utcnow()
        
        await database.doctor_profiles.update_one(
            {"user_id": user_id},
            {"$set": update_data}
        )
        
        return {
            "message": f"Estado cambiado a {'Disponible' if new_availability else 'No Disponible'}",
            "available": new_availability,
            "last_online_at": update_data.get("last_online_at")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al cambiar estado: {str(e)}"
        )

@app.put("/api/doctor/availability/{user_id}")
async def update_doctor_availability(user_id: str, status_update: DoctorStatusUpdate):
    """Update doctor availability (only if approved)"""
    try:
        doctor_profile = await database.doctor_profiles.find_one({"user_id": user_id})
        
        if not doctor_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Perfil de doctor no encontrado"
            )
        
        if doctor_profile["verification_status"] != "approved":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo doctores verificados pueden cambiar su disponibilidad"
            )
        
        update_data = {
            "available": status_update.is_online,
            "last_online_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        await database.doctor_profiles.update_one(
            {"user_id": user_id},
            {"$set": update_data}
        )
        
        return {
            "message": "Disponibilidad actualizada",
            "available": status_update.is_online
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error actualizando disponibilidad: {str(e)}"
        )

@app.get("/api/admin/doctors")
async def get_doctors_for_admin():
    """Get all doctors for admin review (admin only)"""
    try:
        # In production, add proper admin authentication here
        doctors = await database.doctor_profiles.find({}).to_list(None)
        
        # Get user details for each doctor
        result = []
        for doctor in doctors:
            # Find user info
            user = await database.users.find_one({"id": doctor["user_id"]})
            
            doctor_info = {
                "id": doctor["id"],
                "user_id": doctor["user_id"],
                "user_name": user["nombre"] if user else "Usuario no encontrado",
                "user_email": user["email"] if user else "Email no encontrado",
                "license_number": doctor["license_number"],
                "license_state": doctor["license_state"],
                "specialty": doctor["specialty"],
                "years_experience": doctor["years_experience"],
                "city": doctor["city"],
                "verification_status": doctor["verification_status"],
                "rating": doctor["rating"],
                "created_at": doctor["created_at"],
                "updated_at": doctor["updated_at"]
            }
            result.append(doctor_info)
        
        return result
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error obteniendo doctores: {str(e)}"
        )

@app.put("/api/admin/doctors/{doctor_id}/verification")
async def update_doctor_verification(doctor_id: str, verification: VerificationUpdate):
    """Update doctor verification status (admin only)"""
    try:
        # In production, add proper admin authentication here
        
        result = await database.doctor_profiles.update_one(
            {"id": doctor_id},
            {
                "$set": {
                    "verification_status": verification.verification_status,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Doctor no encontrado"
            )
        
        return {
            "message": f"Estado de verificación actualizado a {verification.verification_status}",
            "verification_status": verification.verification_status
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error actualizando verificación: {str(e)}"
        )

@app.get("/api/doctor/appointments/pending/{doctor_id}")
async def get_pending_appointments(doctor_id: str):
    """Get pending appointments for a doctor"""
    try:
        # First check if doctor is available and verified
        doctor_profile = await database.doctor_profiles.find_one({"user_id": doctor_id})
        
        if not doctor_profile or not doctor_profile.get("available") or doctor_profile.get("verification_status") != "approved":
            return []
        
        # Get pending appointments assigned to this doctor
        appointments = await database.appointments.find({
            "doctor_id": doctor_id,
            "status": "pending"
        }).to_list(None)
        
        # Format for frontend
        formatted_appointments = []
        for apt in appointments:
            formatted_apt = {
                "id": apt["id"],
                "patient_name": apt["patient_name"],
                "reason": apt["reason"],
                "language": apt["language"],
                "estimated_duration": apt["estimated_duration"],
                "start_at": apt["start_at"],
                "end_at": apt["end_at"],
                "status": apt["status"],
                "created_at": apt["created_at"]
            }
            formatted_appointments.append(formatted_apt)
        
        return formatted_appointments
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error obteniendo citas: {str(e)}"
        )

@app.post("/api/doctor/appointments/{appointment_id}/action")
async def handle_appointment_action(appointment_id: str, action_data: AppointmentAction):
    """Accept or reject an appointment"""
    try:
        appointment = await database.appointments.find_one({"id": appointment_id})
        
        if not appointment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cita no encontrada"
            )
        
        if appointment["status"] != "pending":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Esta cita ya ha sido procesada"
            )
        
        if action_data.action == "accept":
            # Accept the appointment
            await database.appointments.update_one(
                {"id": appointment_id},
                {
                    "$set": {
                        "status": "accepted",
                        "doctor_id": action_data.doctor_id,  # Confirm doctor assignment
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            return {
                "message": "Cita aceptada exitosamente",
                "appointment_id": appointment_id,
                "status": "accepted",
                "jitsi_room": f"appointment_{appointment_id}"
            }
            
        elif action_data.action == "reject":
            # Find next available doctor and reassign
            available_doctors = await database.doctor_profiles.find({
                "verification_status": "approved",
                "available": True,
                "user_id": {"$ne": action_data.doctor_id}  # Exclude current doctor
            }).to_list(None)
            
            if available_doctors:
                # Assign to next doctor (simple round-robin for now)
                next_doctor = available_doctors[0]
                await database.appointments.update_one(
                    {"id": appointment_id},
                    {
                        "$set": {
                            "doctor_id": next_doctor["user_id"],
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
                return {
                    "message": "Cita rechazada y reasignada",
                    "reassigned_to": next_doctor["user_id"]
                }
            else:
                # No available doctors, mark as cancelled
                await database.appointments.update_one(
                    {"id": appointment_id},
                    {
                        "$set": {
                            "status": "cancelled",
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
                return {
                    "message": "Cita rechazada - No hay doctores disponibles",
                    "status": "cancelled"
                }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error procesando acción: {str(e)}"
        )

@app.get("/api/doctor/appointments/accepted/{doctor_id}")
async def get_accepted_appointments(doctor_id: str):
    """Get accepted appointments for a doctor"""
    try:
        appointments = await database.appointments.find({
            "doctor_id": doctor_id,
            "status": {"$in": ["accepted", "in_progress"]}
        }).to_list(None)
        
        formatted_appointments = []
        for apt in appointments:
            formatted_apt = {
                "id": apt["id"],
                "patient_id": apt["patient_id"],
                "patient_name": apt["patient_name"],
                "reason": apt["reason"],
                "language": apt["language"],
                "estimated_duration": apt["estimated_duration"],
                "start_at": apt["start_at"],
                "end_at": apt["end_at"],
                "status": apt["status"],
                "jitsi_room": f"appointment_{apt['id']}",
                "created_at": apt["created_at"]
            }
            formatted_appointments.append(formatted_apt)
        
        return formatted_appointments
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error obteniendo citas aceptadas: {str(e)}"
        )

@app.get("/api/patient/history/{patient_id}")
async def get_patient_history(patient_id: str):
    """Get patient history (read-only for doctors)"""
    try:
        # Get patient basic info
        patient = await database.users.find_one({"id": patient_id})
        
        if not patient:
            return {"patient_name": "Paciente no encontrado", "appointments": []}
        
        # Get past appointments
        past_appointments = await database.appointments.find({
            "patient_id": patient_id,
            "status": {"$in": ["done", "cancelled"]}
        }).sort("created_at", -1).to_list(10)  # Last 10 appointments
        
        history = []
        for apt in past_appointments:
            history.append({
                "id": apt["id"],
                "reason": apt["reason"],
                "date": apt["start_at"],
                "status": apt["status"],
                "duration": apt["estimated_duration"]
            })
        
        return {
            "patient_name": patient["nombre"],
            "patient_email": patient["email"],
            "appointments": history
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error obteniendo historial: {str(e)}"
        )

@app.post("/api/appointments/create")
async def create_appointment(
    patient_name: str = Form(...),
    reason: str = Form(...),
    language: str = Form("Español"),
    estimated_duration: int = Form(30)
):
    """Create a new appointment (for testing purposes)"""
    try:
        # Find first available doctor
        available_doctors = await database.doctor_profiles.find({
            "verification_status": "approved",
            "available": True
        }).to_list(None)
        
        if not available_doctors:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No hay doctores disponibles"
            )
        
        # Assign to first available doctor
        assigned_doctor = available_doctors[0]
        
        # Create appointment
        now = datetime.utcnow()
        start_time = now
        end_time = start_time.replace(minute=start_time.minute + estimated_duration)
        
        # Check for overlaps before creating
        has_overlap = await check_appointment_overlap(
            assigned_doctor["user_id"],
            start_time,
            end_time
        )
        
        if has_overlap:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El doctor tiene conflictos de horario en este momento"
            )
        
        appointment_data = {
            "id": str(uuid.uuid4()),
            "patient_id": str(uuid.uuid4()),  # Mock patient ID
            "doctor_id": assigned_doctor["user_id"],
            "patient_name": patient_name,
            "reason": reason,
            "language": language,
            "estimated_duration": estimated_duration,
            "start_at": start_time,
            "end_at": end_time,
            "status": "pending",
            "created_at": now,
            "updated_at": now
        }
        
        await database.appointments.insert_one(appointment_data)
        
        return {
            "message": "Cita creada exitosamente",
            "appointment_id": appointment_data["id"],
            "assigned_doctor": assigned_doctor["user_id"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creando cita: {str(e)}"
        )

# Helper function to check appointment overlaps
async def check_appointment_overlap(doctor_id: str, start_at: datetime, end_at: datetime) -> bool:
    """Check if appointment overlaps with existing appointments or blocks"""
    
    # Check existing appointments
    existing_appointments = await database.appointments.find({
        "doctor_id": doctor_id,
        "status": {"$in": ["accepted", "in_progress"]},
        "$or": [
            {
                "start_at": {"$lt": end_at},
                "end_at": {"$gt": start_at}
            }
        ]
    }).to_list(None)
    
    if existing_appointments:
        return True
    
    # Check doctor blocks
    existing_blocks = await database.doctor_blocks.find({
        "doctor_id": doctor_id,
        "$or": [
            {
                "start_at": {"$lt": end_at},
                "end_at": {"$gt": start_at}
            }
        ]
    }).to_list(None)
    
    return len(existing_blocks) > 0

@app.get("/api/doctor/agenda/{doctor_id}")
async def get_doctor_agenda(doctor_id: str, week_start: str = None):
    """Get doctor's weekly agenda"""
    try:
        # Parse week start date
        if week_start:
            week_start_date = datetime.fromisoformat(week_start.replace('Z', '+00:00'))
        else:
            # Default to current week
            today = datetime.utcnow()
            days_since_monday = today.weekday()
            week_start_date = today - timedelta(days=days_since_monday)
            week_start_date = week_start_date.replace(hour=0, minute=0, second=0, microsecond=0)
        
        week_end_date = week_start_date + timedelta(days=7)
        
        # Get appointments for the week
        appointments = await database.appointments.find({
            "doctor_id": doctor_id,
            "status": {"$in": ["accepted", "in_progress", "done"]},
            "start_at": {"$gte": week_start_date, "$lt": week_end_date}
        }).sort("start_at", 1).to_list(None)
        
        # Get blocks for the week
        blocks = await database.doctor_blocks.find({
            "doctor_id": doctor_id,
            "start_at": {"$gte": week_start_date, "$lt": week_end_date}
        }).sort("start_at", 1).to_list(None)
        
        # Format response
        formatted_appointments = []
        for apt in appointments:
            formatted_appointments.append({
                "id": apt["id"],
                "patient_name": apt["patient_name"],
                "reason": apt["reason"],
                "language": apt["language"],
                "start_at": apt["start_at"],
                "end_at": apt["end_at"],
                "status": apt["status"],
                "type": "appointment"
            })
        
        formatted_blocks = []
        for block in blocks:
            formatted_blocks.append({
                "id": block["id"],
                "reason": block["reason"],
                "start_at": block["start_at"],
                "end_at": block["end_at"],
                "type": "block"
            })
        
        return {
            "week_start": week_start_date,
            "week_end": week_end_date,
            "appointments": formatted_appointments,
            "blocks": formatted_blocks
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error obteniendo agenda: {str(e)}"
        )

@app.post("/api/doctor/blocks/{doctor_id}")
async def create_doctor_block(doctor_id: str, block_data: BlockHorario):
    """Create a time block for doctor"""
    try:
        # Check if block overlaps with existing appointments
        has_overlap = await check_appointment_overlap(
            doctor_id,
            block_data.start_at,
            block_data.end_at
        )
        
        if has_overlap:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El bloqueo se solapa con citas existentes"
            )
        
        block_doc = {
            "id": str(uuid.uuid4()),
            "doctor_id": doctor_id,
            "start_at": block_data.start_at,
            "end_at": block_data.end_at,
            "reason": block_data.reason,
            "created_at": datetime.utcnow()
        }
        
        await database.doctor_blocks.insert_one(block_doc)
        
        return {
            "message": "Horario bloqueado exitosamente",
            "block_id": block_doc["id"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creando bloqueo: {str(e)}"
        )

@app.delete("/api/doctor/blocks/{doctor_id}")
async def clear_all_doctor_blocks(doctor_id: str):
    """Clear all time blocks for doctor"""
    try:
        result = await database.doctor_blocks.delete_many({"doctor_id": doctor_id})
        
        return {
            "message": f"Se eliminaron {result.deleted_count} bloqueos",
            "deleted_count": result.deleted_count
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error eliminando bloqueos: {str(e)}"
        )

@app.delete("/api/doctor/blocks/{doctor_id}/{block_id}")
async def delete_doctor_block(doctor_id: str, block_id: str):
    """Delete a specific time block"""
    try:
        result = await database.doctor_blocks.delete_one({
            "doctor_id": doctor_id,
            "id": block_id
        })
        
        if result.deleted_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Bloqueo no encontrado"
            )
        
        return {"message": "Bloqueo eliminado exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error eliminando bloqueo: {str(e)}"
        )

@app.post("/api/doctor/blocks/{doctor_id}/quick-afternoon")
async def block_tomorrow_afternoon(doctor_id: str):
    """Quick block for tomorrow afternoon (2 PM - 6 PM)"""
    try:
        tomorrow = datetime.utcnow() + timedelta(days=1)
        start_at = tomorrow.replace(hour=14, minute=0, second=0, microsecond=0)  # 2 PM
        end_at = tomorrow.replace(hour=18, minute=0, second=0, microsecond=0)    # 6 PM
        
        # Check for overlaps
        has_overlap = await check_appointment_overlap(doctor_id, start_at, end_at)
        
        if has_overlap:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Hay citas programadas en ese horario"
            )
        
        block_doc = {
            "id": str(uuid.uuid4()),
            "doctor_id": doctor_id,
            "start_at": start_at,
            "end_at": end_at,
            "reason": "Mañana por la tarde - Bloqueado",
            "created_at": datetime.utcnow()
        }
        
        await database.doctor_blocks.insert_one(block_doc)
        
        return {
            "message": "Mañana por la tarde bloqueado (2 PM - 6 PM)",
            "block_id": block_doc["id"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creando bloqueo rápido: {str(e)}"
        )

# Update the appointment action handler to include overlap checking
@app.post("/api/doctor/appointments/{appointment_id}/action")
async def handle_appointment_action(appointment_id: str, action_data: AppointmentAction):
    """Accept or reject an appointment"""
    try:
        appointment = await database.appointments.find_one({"id": appointment_id})
        
        if not appointment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cita no encontrada"
            )
        
        if appointment["status"] != "pending":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Esta cita ya ha sido procesada"
            )
        
        if action_data.action == "accept":
            # Check for overlaps before accepting
            has_overlap = await check_appointment_overlap(
                action_data.doctor_id,
                appointment["start_at"],
                appointment["end_at"]
            )
            
            if has_overlap:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="No se puede aceptar: conflicto de horario"
                )
            
            # Accept the appointment
            await database.appointments.update_one(
                {"id": appointment_id},
                {
                    "$set": {
                        "status": "accepted",
                        "doctor_id": action_data.doctor_id,  # Confirm doctor assignment
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            return {
                "message": "Cita aceptada exitosamente",
                "appointment_id": appointment_id,
                "status": "accepted",
                "jitsi_room": f"appointment_{appointment_id}"
            }
            
        elif action_data.action == "reject":
            # Find next available doctor and reassign
            available_doctors = await database.doctor_profiles.find({
                "verification_status": "approved",
                "available": True,
                "user_id": {"$ne": action_data.doctor_id}  # Exclude current doctor
            }).to_list(None)
            
            if available_doctors:
                # Assign to next doctor (simple round-robin for now)
                next_doctor = available_doctors[0]
                await database.appointments.update_one(
                    {"id": appointment_id},
                    {
                        "$set": {
                            "doctor_id": next_doctor["user_id"],
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
                return {
                    "message": "Cita rechazada y reasignada",
                    "reassigned_to": next_doctor["user_id"]
                }
            else:
                # No available doctors, mark as cancelled
                await database.appointments.update_one(
                    {"id": appointment_id},
                    {
                        "$set": {
                            "status": "cancelled",
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
                return {
                    "message": "Cita rechazada - No hay doctores disponibles",
                    "status": "cancelled"
                }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error procesando acción: {str(e)}"
        )

@app.get("/api/stats")
async def get_stats():
    """Get platform statistics"""
    try:
        total_doctors = await database.doctors.count_documents({})
        online_doctors = await database.doctors.count_documents({"en_linea": True})
        offline_doctors = total_doctors - online_doctors
        
        # Payment statistics
        total_payments = await database.payment_transactions.count_documents({})
        successful_payments = await database.payment_transactions.count_documents({"payment_status": "paid"})
        
        return {
            "total_doctors": total_doctors,
            "online_doctors": online_doctors,
            "offline_doctors": offline_doctors,
            "total_payments": total_payments,
            "successful_payments": successful_payments,
            "service": "DOC MEDICAL SERVICE",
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