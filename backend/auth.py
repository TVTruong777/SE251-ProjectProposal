from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
import secrets
from databases import get_db
from sqlalchemy.orm import Session

from models import User

router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBasic()

def verify_user(credentials: HTTPBasicCredentials = Depends(security), db: Session = Depends(get_db)):
    # HTTPBasic uses "username", so we treat username as email
    user = db.query(User).filter(User.email == credentials.username).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Basic"},
        )

    # Compare password safely
    if not secrets.compare_digest(user.password, credentials.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Basic"},
        )

    return user


@router.get("/me")
def read_current_user(user: User = Depends(verify_user)):
    return {
        "email": user.email,
        "full_name": user.full_name,
        "job_title": user.job_title,
        "phone_number": user.phone,
        "location": user.location,
        "bio": user.bio,
        "joinedDate": user.join_date,
    }


@router.post("/login")
def login(user: User = Depends(verify_user)):
    return {
        "message": f"Welcome, {user.full_name}!",
        "email": user.email,
    }

@router.post("/logout")
def logout():
    return {"message": "Logout successful."}

