from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

class JobSchema(BaseModel):
    id: str
    title: str
    company: str
    company_logo: Optional[str] = ""
    description: str
    excerpt: Optional[str] = ""
    location: str
    publication_date: str
    skills_required: List[str]
    apply_url: Optional[str] = ""
    category: Optional[str] = ""
    job_type: Optional[str] = ""
    work_mode: Optional[str] = None
    last_checked_at: Optional[str] = None
    salary: Optional[str] = ""
    source: Optional[str] = "Remotive"
    provider: Optional[str] = None
    source_region: Optional[str] = "Global"

class ResumeSchema(BaseModel):
    id: Optional[str] = None
    user_id: str
    original_filename: str
    text_content: str
    extracted_skills: List[str] = []
    education: List[str] = []
    experience: List[str] = []
    is_fresher: bool = False
    career_stage: Optional[str] = None

class ResumeProfileUpdate(BaseModel):
    extracted_skills: List[str]
    is_fresher: bool

class MatchSchema(BaseModel):
    id: Optional[str] = None
    user_id: str
    resume_id: str
    job_id: str
    match_percentage: float
    matching_skills: List[str]
    missing_skills: List[str]

class CoverLetterRequest(BaseModel):
    resume_text: str
    job_description: str

class CoverLetterResponse(BaseModel):
    cover_letter: str
    email_template: str

class TailorResumeRequest(BaseModel):
    resume_text: str = Field(min_length=1, max_length=40000)
    job_description: str = Field(default="", max_length=30000)
    job_title: str = Field(min_length=1, max_length=300)
    company: str = Field(default="", max_length=300)

class TailorResumeResponse(BaseModel):
    tailored_resume: str
    summary: str
    changes: List[str]
    ai_powered: bool = True

class TailoredResumeSaveRequest(BaseModel):
    job_id: str = Field(min_length=1, max_length=500)
    job_title: str = Field(min_length=1, max_length=300)
    company: str = Field(default="", max_length=300)
    content: str = Field(min_length=1, max_length=40000)

class TailoredResumeSchema(BaseModel):
    id: str
    user_id: str
    resume_id: str
    job_id: str
    job_title: str
    company: str = ""
    content: str
    updated_at: datetime

class RecommendationResponse(BaseModel):
    why_matches: str
    skills_to_improve: List[str]

class UserSchema(BaseModel):
    id: Optional[str] = None
    username: str
    email: str
    hashed_password: str
    created_at: datetime = datetime.utcnow()

class LoginRequest(BaseModel):
    username: str
    password: str

class SignupRequest(BaseModel):
    username: str
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

class ApplicationSchema(BaseModel):
    id: Optional[str] = None
    user_id: str
    job_id: str
    resume_id: str
    applied_at: datetime
    status: str = "Applied"
    cover_letter: str
    job_title: str
    company_name: str

class ApplicationResponse(BaseModel):
    application: ApplicationSchema
    message: str
