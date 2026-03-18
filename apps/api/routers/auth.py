from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from core.database import get_db
from core.security import create_access_token
from models.annotator import Annotator
from schemas import TokenOut, AnnotatorOut

router = APIRouter(prefix="/auth", tags=["auth"])

@router.get("/login/{secret}", response_model=TokenOut)
async def magic_link_login(secret: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Annotator).where(Annotator.secret == secret))
    annotator = result.scalar_one_or_none()
    if annotator is None:
        raise HTTPException(status_code=404, detail="Invalid login link")
    token = create_access_token({"annotator_id": annotator.id})
    return TokenOut(access_token=token, annotator=AnnotatorOut.model_validate(annotator))
