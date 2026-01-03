from typing import Optional

from fastapi import Cookie, APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from auth import ACTIVE_SESSIONS
from databases import get_db, db_dependency
from sqlalchemy.orm import Session

from models import User

router = APIRouter(prefix="/api/user", tags=["User"])

class UserUpdate(BaseModel):
    email: Optional[str] = None
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    job_title: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None

class CreateUser(BaseModel):
    full_name: str
    job_title: str
    phone: str
    location: str
    bio: str
    email: str
    password: str
    confirm_password: str

def get_current_user_id(session_id: str = Cookie(None)):
    """Validates the session ID and returns the associated user_id."""
    
    print(f"DEBUG: get_current_user_id called - session_id={session_id}")
    print(f"DEBUG: ACTIVE_SESSIONS keys: {list(ACTIVE_SESSIONS.keys())}")

    if session_id is None:
        # If no cookie is present, the user is not logged in
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not logged in. Session ID missing.")

    user_id = ACTIVE_SESSIONS.get(session_id)

    if user_id is None:
        # If the Session ID is present but not in our active list (e.g., expired, invalid)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session.")

    print(f"DEBUG: User authenticated - user_id={user_id}")
    return user_id  # Returns the verified integer user ID

@router.get("/me")  # Use /me instead of /{id} for the current user
def get_user_info(current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    # The 'current_user_id' comes from the validated session/token, not the URL
    user = db.query(User).filter(User.user_id == current_user_id).first()
    if not user:
        # This check is mostly for robustness, as the user ID should exist if the token is valid
        raise HTTPException(status_code=404, detail="User not found")

    return user

@router.put("/me")
def update_user_info(user_info: UserUpdate, db: Session = Depends(get_db), current_user_id: int = Depends(get_current_user_id)):
    user_db = db.query(User).filter(User.user_id == current_user_id).first()
    if not user_db:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        if user_info.email and user_db.email != user_info.email:
            user_db.email = user_info.email
        if user_info.full_name and user_db.full_name != user_info.full_name:
            user_db.full_name = user_info.full_name
        # Allow explicit clearing of avatar_url by sending null/empty via API
        if user_info.avatar_url is not None:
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


class ChangePasswordDto(BaseModel):
    current_password: str
    new_password: str


@router.post('/me/change-password')
def change_password(payload: ChangePasswordDto, db: Session = Depends(get_db), current_user_id: int = Depends(get_current_user_id)):
    user_db = db.query(User).filter(User.user_id == current_user_id).first()
    if not user_db:
        raise HTTPException(status_code=404, detail="User not found")

    # Verify current password (plain-text check consistent with this app)
    if user_db.password != payload.current_password:
        raise HTTPException(status_code=401, detail="Current password is incorrect")

    # Update password
    user_db.password = payload.new_password
    db.commit()
    return {"ok": True, "message": "Password changed"}

@router.post("/create_user", status_code=status.HTTP_201_CREATED)
def create_user(new_user: CreateUser, db: db_dependency):
    if not new_user.email:
        raise HTTPException(status_code=400, detail="Email is required")
    if not new_user.password:
        raise HTTPException(status_code=400, detail="Password is required")
    if not new_user.confirm_password:
        raise HTTPException(status_code=400, detail="Confirm password is required")
    if not new_user.full_name:
        raise HTTPException(status_code=400, detail="Full name is required")
    if not new_user.job_title:
        raise HTTPException(status_code=400, detail="Job title is required")
    if not new_user.phone:
        raise HTTPException(status_code=400, detail="Phone number is required")
    if not new_user.location:
        raise HTTPException(status_code=400, detail="Location is required")
    if not new_user.bio:
        raise HTTPException(status_code=400, detail="Bio is required")

    if new_user.password != new_user.confirm_password:
        raise HTTPException(status_code=400, detail="Confirmed password is mismatch")

    db_user = User(
        email = new_user.email,
        password = new_user.password,
        full_name = new_user.full_name,
        job_title = new_user.job_title,
        phone = new_user.phone,
        location = new_user.location,
        bio = new_user.bio
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user