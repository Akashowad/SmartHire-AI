import uuid
import logging
from datetime import datetime
from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from app.services.resume_service import extract_text_from_pdf, extract_text_from_docx, parse_resume
from app.models.schemas import ResumeSchema, ResumeProfileUpdate, TailoredResumeSaveRequest, TailoredResumeSchema
from app.utils.database import db
from app.routes.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

ALLOWED_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
}

@router.post("/upload-resume", response_model=ResumeSchema)
async def upload_resume(file: UploadFile = File(...), is_fresher: bool = Form(False), current_user: dict = Depends(get_current_user)):
    """Handles resume upload, parsing, and storage with robust error handling."""
    file_type = ALLOWED_TYPES.get(file.content_type)
    if not file_type:
        logger.error(f"Unsupported file type: {file.content_type}")
        raise HTTPException(status_code=400, detail="Only PDF and Word (.docx) files are supported.")
        
    try:
        logger.info(f"Processing upload for file: {file.filename}")
        contents = await file.read()

        if file_type == "pdf":
            text = extract_text_from_pdf(contents)
        else:
            text = extract_text_from_docx(contents)

        if not text:
            raise ValueError("No text could be extracted from the file.")

        parsed_data = parse_resume(text)
        
        resume = ResumeSchema(
            id=str(uuid.uuid4()),
            user_id=current_user["id"],
            original_filename=file.filename,
            text_content=text,
            extracted_skills=parsed_data.get("skills", []),
            education=parsed_data.get("education", []),
            experience=parsed_data.get("experience", []),
            is_fresher=is_fresher,
            career_stage="fresher" if is_fresher else "experienced"
        )
        
        # Persistent storage
        if db.db is not None:
            await db.db["resumes"].insert_one(resume.model_dump())
            logger.info("Resume saved successfully to database.")
            
        return resume
    except Exception as e:
        logger.error(f"Resume upload failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process resume: {str(e)}")

@router.patch("/{resume_id}", response_model=ResumeSchema)
async def update_resume_profile(
    resume_id: str,
    profile: ResumeProfileUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update editable matching preferences and skills for the signed-in user's resume."""
    if db.db is None:
        raise HTTPException(status_code=503, detail="Resume storage is unavailable.")

    resume = await db.db["resumes"].find_one({"id": resume_id, "user_id": current_user["id"]})
    if not resume:
        raise HTTPException(status_code=404, detail="Resume profile not found.")

    skills = list(dict.fromkeys(skill.strip() for skill in profile.extracted_skills if skill.strip()))
    updates = {
        "extracted_skills": skills,
        "is_fresher": profile.is_fresher,
        "career_stage": "fresher" if profile.is_fresher else "experienced",
    }
    await db.db["resumes"].update_one({"id": resume_id, "user_id": current_user["id"]}, {"$set": updates})
    resume.update(updates)
    resume.pop("_id", None)
    return ResumeSchema(**resume)

@router.get("/{resume_id}/tailored", response_model=TailoredResumeSchema | None)
async def get_tailored_resume(
    resume_id: str,
    job_id: str,
    current_user: dict = Depends(get_current_user),
):
    if db.db is None:
        raise HTTPException(status_code=503, detail="Resume storage is unavailable.")
    resume = await db.db["resumes"].find_one({"id": resume_id, "user_id": current_user["id"]}, {"_id": 1})
    if not resume:
        raise HTTPException(status_code=404, detail="Resume profile not found.")
    saved = await db.db["tailored_resumes"].find_one({
        "user_id": current_user["id"],
        "resume_id": resume_id,
        "job_id": job_id,
    })
    if not saved:
        return None
    saved.pop("_id", None)
    return TailoredResumeSchema(**saved)

@router.post("/{resume_id}/tailored", response_model=TailoredResumeSchema)
async def save_tailored_resume(
    resume_id: str,
    draft: TailoredResumeSaveRequest,
    current_user: dict = Depends(get_current_user),
):
    if db.db is None:
        raise HTTPException(status_code=503, detail="Resume storage is unavailable.")
    resume = await db.db["resumes"].find_one({"id": resume_id, "user_id": current_user["id"]}, {"_id": 1})
    if not resume:
        raise HTTPException(status_code=404, detail="Resume profile not found.")

    query = {
        "user_id": current_user["id"],
        "resume_id": resume_id,
        "job_id": draft.job_id,
    }
    existing = await db.db["tailored_resumes"].find_one(query, {"id": 1})
    record = {
        **query,
        "id": existing["id"] if existing else str(uuid.uuid4()),
        "job_title": draft.job_title,
        "company": draft.company,
        "content": draft.content,
        "updated_at": datetime.utcnow(),
    }
    await db.db["tailored_resumes"].update_one(query, {"$set": record}, upsert=True)
    return TailoredResumeSchema(**record)
