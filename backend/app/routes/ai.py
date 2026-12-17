import logging
from fastapi import APIRouter, Depends, HTTPException
from app.models.schemas import CoverLetterRequest, CoverLetterResponse, RecommendationResponse, TailorResumeRequest, TailorResumeResponse
from app.services.ai_service import generate_cover_letter_service, generate_recommendations_service, tailor_resume_service
from app.routes.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/cover-letter", response_model=CoverLetterResponse)
async def get_cover_letter(request: CoverLetterRequest):
    """Generates an AI-powered cover letter and email template."""
    try:
        return await generate_cover_letter_service(
            resume_text=request.resume_text,
            job_description=request.job_description
        )
    except Exception as e:
        logger.error(f"AI Cover Letter Error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate AI content.")

@router.post("/recommendations", response_model=RecommendationResponse)
async def get_recommendations(request: CoverLetterRequest):
    """Provides AI-driven insights and skill suggestions."""
    try:
        return await generate_recommendations_service(
            resume_text=request.resume_text,
            job_description=request.job_description
        )
    except Exception as e:
        logger.error(f"AI Recommendations Error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate AI insights.")

@router.post("/tailor-resume", response_model=TailorResumeResponse)
async def tailor_resume(request: TailorResumeRequest, current_user: dict = Depends(get_current_user)):
    """Create a job-specific resume draft without saving over the uploaded resume."""
    try:
        return await tailor_resume_service(
            resume_text=request.resume_text,
            job_title=request.job_title,
            company=request.company,
            job_description=request.job_description,
        )
    except Exception as e:
        logger.error("AI resume tailoring failed (%s)", type(e).__name__)
        raise HTTPException(status_code=502, detail="Resume tailoring is temporarily unavailable. You can still edit the draft manually.")
