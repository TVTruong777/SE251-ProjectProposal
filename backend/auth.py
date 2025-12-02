from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
import secrets
from databases import get_db
from sqlalchemy.orm import Session

from models import User

router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBasic()

from pydantic import BaseModel

class LoginDto(BaseModel):
    username: str  # or email
    password: str

@router.post("/login")
def login(credentials: LoginDto, db: Session = Depends(get_db)):
    # Find user by email
    user = db.query(User).filter(User.email == credentials.username).first()

    if not user or not secrets.compare_digest(user.password, credentials.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    # Return all fields frontend expects
    return {
        "username": user.full_name,
        "email": user.email,
        "avatar": user.avatar_url or "https://placehold.co/200",
        "phone": user.phone or "",
        "location": user.location or "",
        "jobTitle": user.job_title or "",
        "bio": user.bio or "",
        "joinDate": user.join_date.isoformat() if user.join_date else None,
    }

@router.post("/logout")
def logout():
    return {"message": "Logout successful."}

