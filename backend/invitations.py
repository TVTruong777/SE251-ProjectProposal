from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from databases import db_dependency
from models import Project, User, Invitation
from users import get_current_user_id, get_user_info

router = APIRouter(prefix="/api/invitation", tags=["Invitation"])

class InvitationCreate(BaseModel):
    project_id: int
    invited_by: Optional[str] = None
    invited_email: str
    responded_at: Optional[datetime] = None

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_invitation(
    invitation_create: InvitationCreate,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    user_info = get_user_info(current_user_id, db)
    invitation_create.invited_by = user_info.user_id
    db_invitation = Invitation(**invitation_create.dict())
    db.add(db_invitation)
    db.commit()
    db.refresh(db_invitation)

    return db_invitation

@router.post("/bulk", status_code=status.HTTP_200_OK)
def bulk_invitations(invitations: List[InvitationCreate], db: db_dependency):
    created = []
    for invitation in invitations:
        created.append(create_invitation(invitation, db))

    return created