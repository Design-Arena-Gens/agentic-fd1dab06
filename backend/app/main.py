from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
import jwt
import bcrypt
from datetime import datetime, timedelta
import uuid

app = FastAPI()

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

users_db = {}
jobs_db = {}
applications_db = {}
profiles_db = {}

SECRET_KEY = "your-secret-key-change-in-production"
ALGORITHM = "HS256"
security = HTTPBearer()

class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str
    user_type: str  # "employer" or "jobseeker"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class JobPost(BaseModel):
    title: str
    description: str
    skills: List[str]
    location: str
    salary: Optional[str] = None
    company: str

class JobSeekerProfile(BaseModel):
    name: str
    skills: List[str]
    experience: str
    preferred_role: str
    preferred_location: str

class JobApplication(BaseModel):
    job_id: str
    cover_letter: Optional[str] = None

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, user_type: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "user_type": user_type,
        "exp": datetime.utcnow() + timedelta(days=7)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.post("/api/auth/signup")
async def signup(user: UserSignup):
    if user.email in users_db:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    hashed_pw = hash_password(user.password)
    
    users_db[user.email] = {
        "id": user_id,
        "email": user.email,
        "password": hashed_pw,
        "name": user.name,
        "user_type": user.user_type
    }
    
    token = create_token(user_id, user.email, user.user_type)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user.email,
            "name": user.name,
            "user_type": user.user_type
        }
    }

@app.post("/api/auth/login")
async def login(credentials: UserLogin):
    user = users_db.get(credentials.email)
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"], user["user_type"])
    
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "user_type": user["user_type"]
        }
    }

@app.get("/api/auth/me")
async def get_current_user(payload: dict = Depends(verify_token)):
    user = users_db.get(payload["email"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "user_type": user["user_type"]
    }

@app.post("/api/jobs")
async def create_job(job: JobPost, payload: dict = Depends(verify_token)):
    if payload["user_type"] != "employer":
        raise HTTPException(status_code=403, detail="Only employers can post jobs")
    
    job_id = str(uuid.uuid4())
    jobs_db[job_id] = {
        "id": job_id,
        "employer_id": payload["user_id"],
        "employer_email": payload["email"],
        **job.dict(),
        "created_at": datetime.utcnow().isoformat()
    }
    
    return jobs_db[job_id]

@app.get("/api/jobs")
async def get_jobs(search: Optional[str] = None, location: Optional[str] = None):
    jobs = list(jobs_db.values())
    
    if search:
        search_lower = search.lower()
        jobs = [j for j in jobs if search_lower in j["title"].lower() or search_lower in j["description"].lower()]
    
    if location:
        location_lower = location.lower()
        jobs = [j for j in jobs if location_lower in j["location"].lower()]
    
    return jobs

@app.get("/api/jobs/my-jobs")
async def get_my_jobs(payload: dict = Depends(verify_token)):
    if payload["user_type"] != "employer":
        raise HTTPException(status_code=403, detail="Only employers can view their jobs")
    
    my_jobs = [j for j in jobs_db.values() if j["employer_id"] == payload["user_id"]]
    return my_jobs

@app.get("/api/jobs/{job_id}")
async def get_job(job_id: str):
    job = jobs_db.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@app.post("/api/applications")
async def apply_to_job(application: JobApplication, payload: dict = Depends(verify_token)):
    if payload["user_type"] != "jobseeker":
        raise HTTPException(status_code=403, detail="Only job seekers can apply to jobs")
    
    job = jobs_db.get(application.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    existing = [a for a in applications_db.values() 
                if a["job_id"] == application.job_id and a["applicant_id"] == payload["user_id"]]
    if existing:
        raise HTTPException(status_code=400, detail="Already applied to this job")
    
    app_id = str(uuid.uuid4())
    user = users_db.get(payload["email"])
    profile = profiles_db.get(payload["user_id"], {})
    
    applications_db[app_id] = {
        "id": app_id,
        "job_id": application.job_id,
        "applicant_id": payload["user_id"],
        "applicant_email": payload["email"],
        "applicant_name": user["name"],
        "applicant_profile": profile,
        "cover_letter": application.cover_letter,
        "applied_at": datetime.utcnow().isoformat()
    }
    
    return applications_db[app_id]

@app.get("/api/applications/my-applications")
async def get_my_applications(payload: dict = Depends(verify_token)):
    if payload["user_type"] != "jobseeker":
        raise HTTPException(status_code=403, detail="Only job seekers can view their applications")
    
    my_apps = [a for a in applications_db.values() if a["applicant_id"] == payload["user_id"]]
    
    for app in my_apps:
        job = jobs_db.get(app["job_id"])
        if job:
            app["job"] = job
    
    return my_apps

@app.get("/api/jobs/{job_id}/applications")
async def get_job_applications(job_id: str, payload: dict = Depends(verify_token)):
    if payload["user_type"] != "employer":
        raise HTTPException(status_code=403, detail="Only employers can view applications")
    
    job = jobs_db.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job["employer_id"] != payload["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized to view these applications")
    
    job_apps = [a for a in applications_db.values() if a["job_id"] == job_id]
    return job_apps

@app.post("/api/profile")
async def create_or_update_profile(profile: JobSeekerProfile, payload: dict = Depends(verify_token)):
    if payload["user_type"] != "jobseeker":
        raise HTTPException(status_code=403, detail="Only job seekers can create profiles")
    
    profiles_db[payload["user_id"]] = {
        "user_id": payload["user_id"],
        **profile.dict(),
        "updated_at": datetime.utcnow().isoformat()
    }
    
    return profiles_db[payload["user_id"]]

@app.get("/api/profile")
async def get_profile(payload: dict = Depends(verify_token)):
    if payload["user_type"] != "jobseeker":
        raise HTTPException(status_code=403, detail="Only job seekers have profiles")
    
    profile = profiles_db.get(payload["user_id"])
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    return profile
