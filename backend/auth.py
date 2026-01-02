from fastapi import APIRouter, Depends, HTTPException, status, Cookie
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.responses import JSONResponse
import secrets
from secrets import token_urlsafe
from databases import get_db
from sqlalchemy.orm import Session

from models import User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
security = HTTPBasic()
ACTIVE_SESSIONS = {}

from pydantic import BaseModel

class LoginDto(BaseModel):
    username: str  # or email
    password: str


def store_session_data(user_id: int):
    """Generates a Session ID and stores it linked to the user_id."""
    session_id = token_urlsafe(32)
    # Store the mapping: Session ID -> User ID
    ACTIVE_SESSIONS[session_id] = user_id
    return session_id


@router.post("/login")
def login(credentials: LoginDto, db: Session = Depends(get_db)):
    # 1. AUTHENTICATION (Your existing logic)
    user = db.query(User).filter(User.email == credentials.username).first()

    if not user or not secrets.compare_digest(user.password, credentials.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    # 2. SESSION CREATION (The necessary "storing" function)
    session_id = store_session_data(user.user_id)

    # 3. RESPONSE AND SECURE COOKIE
    # We must use a JSONResponse object to set the cookie header
    response = JSONResponse(
        content={
            "message": "Login successful",
            # Optionally return some basic user data for immediate display
            "username": user.full_name,
            "email": user.email,
            "user_id": user.user_id,  # Less secure to return, but useful for frontend state
        }
    )

    # Set the Session ID in a secure cookie (crucial for security)
    response.set_cookie(
        key="session_id",
        value=session_id,
        httponly=True,  # Prevents JS access
        # For local development over HTTP we must NOT set `secure=True` otherwise
        # browsers will ignore the cookie. In production over HTTPS set `secure=True`.
        secure=False,
        samesite='lax',
        path="/",
    )

    return response

@router.post("/logout")
def logout(session_id: str = Cookie(None)):
    # Remove session from active sessions if present
    if session_id and session_id in ACTIVE_SESSIONS:
        try:
            del ACTIVE_SESSIONS[session_id]
        except Exception:
            pass

    # Return response that clears the cookie on the client
    response = JSONResponse(content={"message": "Logout successful."})
    response.delete_cookie(key="session_id", path="/")
    return response

