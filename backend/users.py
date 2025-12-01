from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from databases import get_db
from sqlalchemy.orm import Session

from models import User

router = APIRouter(prefix="/user", tags=["User"])

class UserUpdate(BaseModel):
    email: Optional[str] = None
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    job_title: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None

@router.get("/{id}")
def get_user_info(id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.user_id == id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user

@router.put("/{id}")
def update_user_info(id: int, user_info: UserUpdate, db: Session = Depends(get_db)):
    user_db = db.query(User).filter(User.user_id == id).first()
    if not user_db:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        if user_info.email and user_db.email != user_info.email:
            user_db.email = user_info.email
        if user_info.full_name and user_db.full_name != user_info.full_name:
            user_db.full_name = user_info.full_name
        if user_info.avatar_url and user_db.avatar_url != user_info.avatar_url:
            user_db.avatar_url = user_info.avatar_url
        if user_info.job_title and user_db.job_title != user_info.job_title:
            user_db.job_title = user_info.job_title
        if user_info.phone and user_db.phone != user_info.phone:
            user_db.phone = user_info.phone
        if user_info.location and user_db.location != user_info.location:
            user_db.location = user_info.location
        if user_info.bio and user_db.bio != user_info.bio:
            user_db.bio = user_info.bio

        db.commit()
        db.refresh (user_db)
        return user_db
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))