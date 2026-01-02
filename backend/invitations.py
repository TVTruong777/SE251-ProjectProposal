from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session # Assuming db_dependency returns a Session

from databases import db_dependency
from models import Project, User, Invitation, ProjectMembers, MemberRole # Assuming ProjectMembers is your junction table
from users import get_current_user_id, get_user_info
import enum

router = APIRouter(prefix="/api/invitation", tags=["Invitation"])

# --- Pydantic Models ---

class InvitationCreate(BaseModel):
    project_id: int
    invited_by: Optional[int] = None
    invited_email: str
    responded_at: Optional[datetime] = None

class InvitationStatus(enum.Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"

class InvitationResponse(BaseModel):
    status: str

class InvitationDisplay(BaseModel):
    invitation_id: int
    projectName: str
    invitedBy: str
    invitedEmail: str
    status: str
    invited_at: datetime
    responded_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# --- Utility Function ---

def add_user_to_project(project_id: int, user_id: int, db: db_dependency, role: Optional[str] = None,
                        can_edit: Optional[bool] = None, can_delete: Optional[bool] = None,
                        can_invite: Optional[bool] = None):
    """
    Creates an entry in the ProjectMembers association table.
    """
    try:
        existing_membership = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == project_id,
            ProjectMembers.user_id == user_id
        ).first()

        if existing_membership:
            return existing_membership

        # Determine role/permissions defaults based on provided role or viewer
        resolved_role = MemberRole.viewer
        if role:
            try:
                resolved_role = MemberRole(role) if not isinstance(role, MemberRole) else role
            except Exception:
                resolved_role = MemberRole.viewer

        # Default permissions by role if not explicitly provided
        if can_edit is None or can_delete is None or can_invite is None:
            if resolved_role == MemberRole.admin:
                default_can_edit, default_can_delete, default_can_invite = True, True, True
            elif resolved_role == MemberRole.editor:
                default_can_edit, default_can_delete, default_can_invite = True, False, False
            else:
                default_can_edit, default_can_delete, default_can_invite = False, False, False

            can_edit = default_can_edit if can_edit is None else can_edit
            can_delete = default_can_delete if can_delete is None else can_delete
            can_invite = default_can_invite if can_invite is None else can_invite

        new_membership = ProjectMembers(
            project_id=project_id,
            user_id=user_id,
            role=resolved_role,
            can_edit=can_edit,
            can_delete=can_delete,
            can_invite=can_invite,
            joined_at=datetime.now()
        )

        db.add(new_membership)
        db.commit()
        db.refresh(new_membership)
        return new_membership

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error adding user to project. Project or User ID may be invalid."
        )
    except Exception as e:
        db.rollback()
        print(f"An unexpected error occurred: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to finalize project membership."
        )

# --- Endpoints ---

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_invitation(
    invitation_create: InvitationCreate,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    user_info = get_user_info(current_user_id, db)

    # Server-side check: inviter must have invite permission in the project
    pm = db.query(ProjectMembers).filter(
        ProjectMembers.project_id == invitation_create.project_id,
        ProjectMembers.user_id == user_info.user_id
    ).first()

    if not pm or not pm.can_invite:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="You do not have permission to invite members to this project")

    invitation_data = invitation_create.model_dump()
    invitation_data["invited_by"] = user_info.user_id

    db_invitation = Invitation(**invitation_data)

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

@router.get("/sent_by_user/{sender_user_id}", status_code=status.HTTP_200_OK)
def get_invitations_sent_by(db: db_dependency, sender_user_id: int):
    db_invitations = db.query(Invitation).filter(
        Invitation.invited_by == sender_user_id,
        Invitation.status == 'pending'
    ).all()
    if not db_invitations:
        return []
    return db_invitations


@router.get("/get_my_invitations", response_model=List[InvitationDisplay], status_code=status.HTTP_200_OK)
def get_my_invitations(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    current_user = get_user_info(current_user_id, db)

    # 1. Select ALL required fields explicitly
    db_invitations = (
        db.query(
            Invitation.invitation_id.label("invitation_id"),
            Invitation.invited_email.label("invitedEmail"),  # Explicitly selected
            Invitation.status.label("status"),  # Explicitly selected
            Invitation.invited_at.label("invited_at"),  # Explicitly selected
            Invitation.responded_at.label("responded_at"),  # Explicitly selected
            Project.name.label("projectName"),  # Joined field
            User.full_name.label("invitedBy")  # Joined field
        )
        .join(Project, Invitation.project_id == Project.project_id)
        .join(User, Invitation.invited_by == User.user_id)
        .filter(Invitation.invited_email == current_user.email, Invitation.status == 'pending')
        .all()  # This now returns a list of tuples/rows (not ORM objects)
    )

    invitation_list = []

    # 2. Iterate over the list of tuples/rows and create a dictionary directly
    for row in db_invitations:
        # Convert the SQLAlchemy row object directly into a dictionary
        combined_data = row._asdict()

        # Pydantic will now validate this complete dictionary
        invitation_list.append(InvitationDisplay(**combined_data))

    return invitation_list

@router.put("/{invitation_id}", status_code=status.HTTP_200_OK)
def response_invitation(
        db: db_dependency,
        response: InvitationResponse,
        invitation_id: int,
        current_user_id: int = Depends(get_current_user_id)
):
    current_user = get_user_info(current_user_id, db)

    db_invitation = db.query(Invitation).filter(
        Invitation.invitation_id == invitation_id,
        Invitation.invited_email == current_user.email
    ).first()

    if not db_invitation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found or unauthorized.")

    # FIX C: Check status strings directly
    if db_invitation.status in ['accepted', 'declined']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invitation status is already '{db_invitation.status}' and cannot be responded to."
        )

    try:
        if response.status not in ['accepted', 'declined']:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                                detail="Status must be 'accepted' or 'declined'.")

        db_invitation.status = response.status
        db_invitation.responded_at = datetime.now()

        db.commit()
        db.refresh(db_invitation)

        if response.status == 'accepted':
            # When accepting, grant membership with role & permissions based on the invitation's target_role
            target_role = None
            try:
                target_role = db_invitation.target_role.value if db_invitation.target_role is not None else None
            except Exception:
                target_role = None

            add_user_to_project(db_invitation.project_id, current_user_id, db, role=target_role)

        return db_invitation

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail="An error occurred during update.")