from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Request, Response, Depends
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
import resend
import csv
import io
import bcrypt
import jwt
import requests
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend configuration
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-super-secret-jwt-key-change-in-production')
JWT_ALGORITHM = "HS256"

# Admin credentials
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@promoplugin.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'PromoAdmin2024!')

# Object Storage Configuration
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
APP_NAME = "promo-plugin"
storage_key = None

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== PASSWORD & JWT HELPERS ====================

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Non autenticato")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token non valido")
        user = await db.admin_users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utente non trovato")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token scaduto")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token non valido")

# ==================== OBJECT STORAGE HELPERS ====================

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    if not EMERGENT_KEY:
        logger.warning("EMERGENT_LLM_KEY not set, storage disabled")
        return None
    try:
        resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        logger.info("Object storage initialized successfully")
        return storage_key
    except Exception as e:
        logger.error(f"Failed to init storage: {e}")
        return None

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not available")
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple:
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not available")
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ==================== MODELS ====================

class Company(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    logo: Optional[str] = None  # URL to stored image
    promo_code: str
    discount_description: str
    expiry_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CompanyCreate(BaseModel):
    name: str
    logo: Optional[str] = None
    promo_code: str
    discount_description: str
    expiry_date: Optional[str] = None

class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    logo: Optional[str] = None
    promo_code: Optional[str] = None
    discount_description: Optional[str] = None
    expiry_date: Optional[str] = None

class Registration(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    gdpr_consent: bool
    email_sent: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RegistrationCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    gdpr_consent: bool

class EmailRequest(BaseModel):
    recipient_email: EmailStr
    subject: str
    html_content: str

class StatsResponse(BaseModel):
    total_companies: int
    total_registrations: int

class FormSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = "form_settings"
    background_image: Optional[str] = None
    title: str = "Codici Promo Esclusivi"
    description: str = "Registrati per ricevere tutti i codici sconto delle aziende partner dell'evento"
    form_title: str = "Iscriviti all'Evento"
    form_subtitle: str = "Compila il form per ricevere i codici promo"
    submit_button_text: str = "Registrati"
    gdpr_text: str = "Acconsento al trattamento dei miei dati personali ai sensi del GDPR per ricevere comunicazioni relative all'evento"
    success_title: str = "Registrazione Completata!"
    success_message: str = "Controlla la tua casella email. Riceverai a breve tutti i codici promo esclusivi delle aziende partner."
    # Email settings
    email_subject: str = "I tuoi codici promo esclusivi!"
    email_title: str = "I tuoi codici promo"
    email_greeting: str = "Ciao"
    email_intro: str = "Grazie per esserti registrato! Ecco i codici promo esclusivi delle aziende partner dell'evento:"
    email_outro: str = "Conserva questa email per utilizzare i codici quando vorrai!"
    email_footer: str = "Hai ricevuto questa email perché ti sei registrato all'evento."
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FormSettingsUpdate(BaseModel):
    background_image: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    form_title: Optional[str] = None
    form_subtitle: Optional[str] = None
    submit_button_text: Optional[str] = None
    gdpr_text: Optional[str] = None
    success_title: Optional[str] = None
    success_message: Optional[str] = None
    email_subject: Optional[str] = None
    email_title: Optional[str] = None
    email_greeting: Optional[str] = None
    email_intro: Optional[str] = None
    email_outro: Optional[str] = None
    email_footer: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AdminUser(BaseModel):
    id: str
    email: str
    name: str

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/login")
async def login(request: LoginRequest, response: Response):
    user = await db.admin_users.find_one({"email": request.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    
    if not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    
    access_token = create_access_token(user["id"], user["email"])
    
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=86400,
        path="/"
    )
    
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"]
    }

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logout effettuato"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"]
    }

# ==================== ROOT ENDPOINT ====================

@api_router.get("/")
async def root():
    return {"message": "Event Promo Plugin API"}

# ==================== IMAGE UPLOAD ENDPOINT ====================

@api_router.post("/upload/image")
async def upload_image(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Il file deve essere un'immagine")
    
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File troppo grande (max 5MB)")
    
    ext = file.filename.split(".")[-1] if file.filename and "." in file.filename else "jpg"
    path = f"{APP_NAME}/logos/{uuid.uuid4()}.{ext}"
    
    data = await file.read()
    result = put_object(path, data, file.content_type or "image/jpeg")
    
    return {"path": result["path"], "url": f"/api/images/{result['path']}"}

@api_router.get("/images/{path:path}")
async def get_image(path: str):
    try:
        data, content_type = get_object(path)
        return Response(content=data, media_type=content_type)
    except Exception as e:
        logger.error(f"Failed to get image: {e}")
        raise HTTPException(status_code=404, detail="Immagine non trovata")

# ==================== COMPANY ENDPOINTS ====================

@api_router.post("/companies", response_model=Company)
async def create_company(company_data: CompanyCreate):
    company = Company(**company_data.model_dump())
    doc = company.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.companies.insert_one(doc)
    return company

@api_router.get("/companies", response_model=List[Company])
async def get_companies():
    companies = await db.companies.find({}, {"_id": 0}).to_list(1000)
    for c in companies:
        if isinstance(c.get('created_at'), str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
        if isinstance(c.get('updated_at'), str):
            c['updated_at'] = datetime.fromisoformat(c['updated_at'])
    return companies

@api_router.get("/companies/{company_id}", response_model=Company)
async def get_company(company_id: str):
    company = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    if isinstance(company.get('created_at'), str):
        company['created_at'] = datetime.fromisoformat(company['created_at'])
    if isinstance(company.get('updated_at'), str):
        company['updated_at'] = datetime.fromisoformat(company['updated_at'])
    return company

@api_router.put("/companies/{company_id}", response_model=Company)
async def update_company(company_id: str, company_data: CompanyUpdate):
    existing = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Company not found")
    
    update_data = {k: v for k, v in company_data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.companies.update_one({"id": company_id}, {"$set": update_data})
    updated = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return updated

@api_router.delete("/companies/{company_id}")
async def delete_company(company_id: str):
    result = await db.companies.delete_one({"id": company_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Company not found")
    return {"message": "Company deleted successfully"}

# ==================== REGISTRATION ENDPOINTS ====================

@api_router.post("/registrations", response_model=Registration)
async def create_registration(reg_data: RegistrationCreate):
    if not reg_data.gdpr_consent:
        raise HTTPException(status_code=400, detail="GDPR consent is required")
    
    existing = await db.registrations.find_one({"email": reg_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    registration = Registration(**reg_data.model_dump())
    doc = registration.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.registrations.insert_one(doc)
    
    email_sent = await send_promo_email(registration)
    if email_sent:
        await db.registrations.update_one({"id": registration.id}, {"$set": {"email_sent": True}})
        registration.email_sent = True
    
    return registration

@api_router.get("/registrations", response_model=List[Registration])
async def get_registrations():
    registrations = await db.registrations.find({}, {"_id": 0}).to_list(1000)
    for r in registrations:
        if isinstance(r.get('created_at'), str):
            r['created_at'] = datetime.fromisoformat(r['created_at'])
    return registrations

@api_router.delete("/registrations/{registration_id}")
async def delete_registration(registration_id: str):
    result = await db.registrations.delete_one({"id": registration_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Registration not found")
    return {"message": "Registration deleted successfully"}

# ==================== STATS ENDPOINT ====================

@api_router.get("/stats", response_model=StatsResponse)
async def get_stats():
    total_companies = await db.companies.count_documents({})
    total_registrations = await db.registrations.count_documents({})
    return StatsResponse(total_companies=total_companies, total_registrations=total_registrations)

# ==================== FORM SETTINGS ENDPOINTS ====================

@api_router.get("/settings/form", response_model=FormSettings)
async def get_form_settings():
    settings = await db.form_settings.find_one({"id": "form_settings"}, {"_id": 0})
    if not settings:
        return FormSettings()
    if isinstance(settings.get('updated_at'), str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return settings

@api_router.put("/settings/form", response_model=FormSettings)
async def update_form_settings(data: FormSettingsUpdate):
    existing = await db.form_settings.find_one({"id": "form_settings"}, {"_id": 0})
    
    if existing:
        update_data = {k: v for k, v in data.model_dump().items() if v is not None}
        update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.form_settings.update_one({"id": "form_settings"}, {"$set": update_data})
    else:
        settings = FormSettings(**{k: v for k, v in data.model_dump().items() if v is not None})
        doc = settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.form_settings.insert_one(doc)
    
    updated = await db.form_settings.find_one({"id": "form_settings"}, {"_id": 0})
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return updated

# ==================== CSV EXPORT ====================

@api_router.get("/export/registrations")
async def export_registrations_csv():
    registrations = await db.registrations.find({}, {"_id": 0}).to_list(1000)
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Nome", "Cognome", "Email", "Telefono", "Consenso GDPR", "Email Inviata", "Data Registrazione"])
    
    for r in registrations:
        writer.writerow([
            r.get('id', ''),
            r.get('first_name', ''),
            r.get('last_name', ''),
            r.get('email', ''),
            r.get('phone', ''),
            "Si" if r.get('gdpr_consent') else "No",
            "Si" if r.get('email_sent') else "No",
            r.get('created_at', '')
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=registrazioni.csv"}
    )

# ==================== EMAIL FUNCTIONS ====================

async def send_promo_email(registration: Registration) -> bool:
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not configured, skipping email send")
        return False
    
    try:
        companies = await db.companies.find({}, {"_id": 0}).to_list(1000)
        if not companies:
            logger.warning("No companies found, skipping email send")
            return False
        
        # Get email settings
        settings = await db.form_settings.find_one({"id": "form_settings"}, {"_id": 0})
        if not settings:
            settings = {}
        
        email_subject = settings.get('email_subject', 'I tuoi codici promo esclusivi!')
        
        html_content = generate_email_html(registration, companies, settings)
        
        params = {
            "from": SENDER_EMAIL,
            "to": [registration.email],
            "subject": email_subject,
            "html": html_content
        }
        
        email = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {registration.email}, id: {email.get('id')}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {registration.email}: {str(e)}")
        return False

def generate_email_html(registration: Registration, companies: list, settings: dict = None) -> str:
    if settings is None:
        settings = {}
    
    # Get customizable texts
    email_title = settings.get('email_title', 'I tuoi codici promo')
    email_greeting = settings.get('email_greeting', 'Ciao')
    email_intro = settings.get('email_intro', 'Grazie per esserti registrato! Ecco i codici promo esclusivi delle aziende partner dell\'evento:')
    email_outro = settings.get('email_outro', 'Conserva questa email per utilizzare i codici quando vorrai!')
    email_footer = settings.get('email_footer', 'Hai ricevuto questa email perché ti sei registrato all\'evento.')
    
    # Get backend URL for images
    backend_url = os.environ.get('BACKEND_PUBLIC_URL', 'https://promo-form-plugin.preview.emergentagent.com')
    
    promo_rows = ""
    for company in companies:
        logo_url = company.get('logo', '')
        
        # Build logo HTML
        if logo_url:
            # If it's a relative path, make it absolute
            if logo_url.startswith('/api/'):
                logo_url = f"{backend_url}{logo_url}"
            
            logo_cell = f'''
                <td style="padding: 16px 8px 16px 16px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; width: 56px;">
                    <img src="{logo_url}" alt="{company.get("name", "")}" width="40" height="40" style="display: block; width: 40px; height: 40px; object-fit: cover; border-radius: 6px; border: 1px solid #e2e8f0;" />
                </td>
            '''
        else:
            initial = company.get('name', 'A')[0].upper()
            logo_cell = f'''
                <td style="padding: 16px 8px 16px 16px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; width: 56px;">
                    <table cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td style="width: 40px; height: 40px; background-color: #000000; border-radius: 6px; text-align: center; vertical-align: middle; color: #ffffff; font-weight: bold; font-size: 18px; font-family: Arial, sans-serif;">
                                {initial}
                            </td>
                        </tr>
                    </table>
                </td>
            '''
        
        promo_rows += f"""
        <tr>
            {logo_cell}
            <td style="padding: 16px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle;">
                <strong style="color: #0f172a; font-size: 16px; font-family: Arial, sans-serif;">{company.get('name', '')}</strong>
            </td>
            <td style="padding: 16px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle;">
                <table cellpadding="0" cellspacing="0" border="0">
                    <tr>
                        <td style="background-color: #000000; color: #ffffff; padding: 8px 16px; border-radius: 4px; font-family: 'Courier New', monospace; font-weight: bold; font-size: 14px;">
                            {company.get('promo_code', '')}
                        </td>
                    </tr>
                </table>
            </td>
            <td style="padding: 16px 16px 16px 8px; border-bottom: 1px solid #e2e8f0; color: #64748b; vertical-align: middle; font-size: 14px; font-family: Arial, sans-serif;">
                {company.get('discount_description', '')}
            </td>
        </tr>
        """
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; background-color: #fafafa; font-family: Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; padding: 40px 20px;">
            <tr>
                <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
                        <tr>
                            <td style="padding: 40px; text-align: center; border-bottom: 1px solid #e2e8f0;">
                                <h1 style="margin: 0; color: #0f172a; font-size: 28px; font-weight: bold;">
                                    {email_title}
                                </h1>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding: 40px;">
                                <p style="color: #0f172a; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0;">
                                    {email_greeting} <strong>{registration.first_name}</strong>,
                                </p>
                                <p style="color: #64748b; font-size: 14px; line-height: 1.6; margin: 0 0 32px 0;">
                                    {email_intro}
                                </p>
                                <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                                    <tr style="background-color: #f8fafc;">
                                        <th style="padding: 12px 16px; text-align: left; font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em; width: 56px;"></th>
                                        <th style="padding: 12px 8px; text-align: left; font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em;">Azienda</th>
                                        <th style="padding: 12px 8px; text-align: left; font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em;">Codice</th>
                                        <th style="padding: 12px 16px 12px 8px; text-align: left; font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em;">Sconto</th>
                                    </tr>
                                    {promo_rows}
                                </table>
                                <p style="color: #64748b; font-size: 14px; line-height: 1.6; margin: 32px 0 0 0;">
                                    {email_outro}
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding: 24px 40px; background-color: #f8fafc; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="color: #94a3b8; font-size: 12px; margin: 0;">
                                    {email_footer}
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """
    return html

@api_router.post("/send-test-email")
async def send_test_email(request: EmailRequest):
    if not RESEND_API_KEY:
        raise HTTPException(status_code=400, detail="RESEND_API_KEY not configured")
    
    params = {
        "from": SENDER_EMAIL,
        "to": [request.recipient_email],
        "subject": request.subject,
        "html": request.html_content
    }
    
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        return {
            "status": "success",
            "message": f"Email sent to {request.recipient_email}",
            "email_id": email.get("id")
        }
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

@api_router.post("/registrations/{registration_id}/resend-email")
async def resend_promo_email(registration_id: str):
    reg = await db.registrations.find_one({"id": registration_id}, {"_id": 0})
    if not reg:
        raise HTTPException(status_code=404, detail="Registration not found")
    
    if isinstance(reg.get('created_at'), str):
        reg['created_at'] = datetime.fromisoformat(reg['created_at'])
    
    registration = Registration(**reg)
    email_sent = await send_promo_email(registration)
    
    if email_sent:
        await db.registrations.update_one({"id": registration_id}, {"$set": {"email_sent": True}})
        return {"status": "success", "message": "Email sent successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to send email")

# ==================== ADMIN SEEDING ====================

async def seed_admin():
    existing = await db.admin_users.find_one({"email": ADMIN_EMAIL.lower()}, {"_id": 0})
    if existing is None:
        hashed = hash_password(ADMIN_PASSWORD)
        await db.admin_users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL.lower(),
            "password_hash": hashed,
            "name": "Amministratore",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user created: {ADMIN_EMAIL}")
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.admin_users.update_one(
            {"email": ADMIN_EMAIL.lower()},
            {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}}
        )
        logger.info(f"Admin password updated: {ADMIN_EMAIL}")

@app.on_event("startup")
async def startup_event():
    await seed_admin()
    init_storage()
    logger.info("Application started")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
