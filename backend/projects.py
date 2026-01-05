from datetime import datetime, date
from typing import Optional, List, Union
from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from decimal import Decimal
from typing import List
from sqlalchemy.orm import Session

from invitations import InvitationCreate
from databases import db_dependency, get_db
from models import Project, User, ProjectMembers, Invitation, Task, Attachment, Message, Notification
from users import get_current_user_id, get_user_info

router = APIRouter(prefix="/api/project", tags=["Project"])


class ProjectMemberUpdate(BaseModel):
    role: Optional[str] = None
    can_edit: Optional[bool] = None
    can_delete: Optional[bool] = None
    can_invite: Optional[bool] = None



class ProjectCreate(BaseModel):
    name: str
    description: str
    deadline: datetime
    # New field to capture the selected members from the frontend
    # Assuming the frontend sends a list of emails for simplicity
    selected_member_emails: List[str] = []
    created_by: Optional[int] = None

class ProjectMemberCreate(BaseModel):
    project_id: int
    user_id: int
    role: Optional[str] = None
    can_edit: Optional[bool] = False
    can_delete: Optional[bool] = False
    can_invite: Optional[bool] = False

class ProjectDetailsResponse(BaseModel):
    summary: dict
    task_summary: dict
    team_progress: list
    attachments: list

def create_project_member(project_member: ProjectMemberCreate, db: db_dependency):
    db_project_member = ProjectMembers(**project_member.dict())
    db.add(db_project_member)

    return db_project_member

@router.get("/get_user_id_by_email/{email}")
def get_user_id_by_email(email: str, db: db_dependency) -> Optional[int]:
    # Assuming 'User' is your SQLAlchemy User model and has an 'email' column
    user = db.query(User).filter(User.email == email).first()
    return user.user_id if user else None


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_project(
        project_data: ProjectCreate,
        db: db_dependency,
        current_user_id: int = Depends(get_current_user_id)
):
    # 1. Prepare Data and Creator Info
    member_emails = project_data.selected_member_emails

    # Exclude member emails from the project table payload
    project_for_db = project_data.model_dump(exclude={"selected_member_emails"})

    user_info = get_user_info(current_user_id, db)
    if not user_info:
        raise HTTPException(status_code=401, detail="Creator user information is missing.")

    invited_by_id = user_info.user_id
    creator_email = user_info.email

    # Inject the creator's ID into the project payload
    project_for_db["created_by"] = invited_by_id

    # 2. Create the Project and get its ID
    db_project = Project(**project_for_db)
    db.add(db_project)
    db.flush()  # Save to get project_id without committing the transaction

    project_id = db_project.project_id

    # 3. Add Creator as Admin (Immediate Membership)
    create_project_member(ProjectMemberCreate(
        project_id=project_id,
        user_id=invited_by_id,
        role="admin",
        can_edit=True,
        can_delete=True,
        can_invite=True,
    ), db)
    db.flush()

    # 4. Process Selected Members: ALWAYS CREATE INVITATIONS
    invitations_to_create = []

    for email in member_emails:

        # 4A. Filter: Skip the creator, as they are already a member (Step 3).
        if email.lower() == creator_email.lower():
            continue

        # 4B. Filter: Avoid sending duplicate invitations if the same email was selected twice.
        if any(inv.invited_email == email for inv in invitations_to_create):
            continue

        # 4C. Action: Create an Invitation object for every selected collaborator.
        invitations_to_create.append(InvitationCreate(
            project_id=project_id,
            invited_email=email,
        ))

    # 5. Bulk Create Invitations (Adding to the current transaction)
    if invitations_to_create:
        for inv_data in invitations_to_create:
            # Create the SQLAlchemy ORM object
            invitation_data_dict = inv_data.model_dump(exclude={'invited_by'})

            db_invitation = Invitation(
                **invitation_data_dict,
                invited_by=invited_by_id  # This is now the ONLY place 'invited_by' is set
            )
            db.add(db_invitation)

    # 6. Final Commit (Saves the Project, Creator Member, and all Invitations atomically)
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create project and invitations: {e}")

    db.refresh(db_project)

    return db_project

@router.delete("/{project_id}")
def delete_project(db: db_dependency, project_id: int, current_user_id: int = Depends(get_current_user_id)):
    # 1. Find the project
    db_project = db.query(Project).filter(Project.project_id == project_id).first()

    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        # 3. Manually delete all "Child" records first to satisfy Foreign Key constraints
        # Delete in order of dependency
        db.query(Invitation).filter(Invitation.project_id == project_id).delete()
        db.query(ProjectMembers).filter(ProjectMembers.project_id == project_id).delete()
        db.query(Task).filter(Task.project_id == project_id).delete()
        db.query(Attachment).filter(Attachment.project_id == project_id).delete()
        db.query(Message).filter(Message.project_id == project_id).delete()
        db.query(Notification).filter(Notification.related_project_id == project_id).delete()

        # 4. Finally, delete the project itself
        db.delete(db_project)
        db.commit()
        return {"message": "Project and all related data deleted successfully"}

    except Exception as e:
        db.rollback()
        # Log the full error to your console so you can see exactly which table failed
        print(f"DELETE ERROR: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal Server Error during deletion")

@router.delete("/{project_id}/leave")
def leave_project(db: db_dependency, project_id: int, user_id: int = Depends(get_current_user_id)):
    db_project_member = db.query(ProjectMembers).filter(ProjectMembers.project_id == project_id, ProjectMembers.user_id == user_id).first()
    if not db_project_member:
        raise HTTPException(status_code=404, detail="Project member not found")
    try:
        db.delete(db_project_member)
        db.commit()
        return {"message": "You have left the project"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete project and invitations: {e}")

@router.get("/get_all_contacts", status_code=status.HTTP_200_OK)
def get_all_contact(db: db_dependency):
    try:
        query = text("SELECT full_name, email FROM User")
        result = db.execute(query).fetchall()

        contacts = [
            {
                "full_name": row.full_name,
                "email": row.email
            }
            for row in result
        ]

        return contacts
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )

@router.get("/get_my_project", status_code=status.HTTP_200_OK)
def get_my_project(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    user_info = get_user_info(current_user_id, db)
    projects = db.query(Project).filter(Project.created_by == user_info.user_id).all()
    if not projects:
        return []

    # Add member count to each project
    result = []
    for project in projects:
        member_count = db.query(ProjectMembers).filter(ProjectMembers.project_id == project.project_id).count()
        project_dict = {
            "project_id": project.project_id,
            "name": project.name,
            "description": project.description,
            "status": project.status,
            "progress_percent": project.progress_percent,
            "deadline": project.deadline,
            "created_by": project.created_by,
            "created_at": project.created_at,
            "updated_at": project.updated_at,
            "member_count": member_count
        }
        result.append(project_dict)
    
    return result

@router.get("/get_joined_project", status_code=status.HTTP_200_OK)
def get_joined_project(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    try:
        query = text("CALL GetProjectsUserIsMemberNotCreator(:p_user_id)")
        result = db.execute(query, {"p_user_id": current_user_id})

        rows = result.fetchall()

        # Convert SQLAlchemy rows to dictionaries and add member count
        projects = [dict(row._mapping) for row in rows]
        
        for project in projects:
            member_count = db.query(ProjectMembers).filter(ProjectMembers.project_id == project['project_id']).count()
            project['member_count'] = member_count
        
        return projects

    except Exception as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.get("/get_project_detail/{project_id}", response_model=ProjectDetailsResponse, status_code=status.HTTP_200_OK)
def get_project_detail(project_id: int, db: db_dependency):
    try:
        query = text("CALL GetProjectDetails(:p_project_id)")

        # 1. Get the raw connection object
        # This is the key change to access the low-level cursor
        with db.connection() as connection:

            # 2. Execute the query on the connection object
            # Note: We use connection.execute() here, not db.execute()
            result = connection.execute(query, {"p_project_id": project_id})

            # Use the result object's cursor to handle multiple sets
            cursor = result.cursor

            # --- Result Set 1: Project Summary (Single Row) ---
            # Fetch the result and check if a project was found
            project_summary_row = cursor.fetchone()
            if not project_summary_row:
                raise HTTPException(status_code=404, detail=f"Project with ID {project_id} not found.")

            # Get column names for mapping
            cols_1 = [col[0] for col in cursor.description]
            summary = dict(zip(cols_1, project_summary_row))

            # --- Result Set 2: Task Summary (Single Row) ---
            # Move to the next result set
            if not cursor.nextset():
                # This should ideally not happen if the procedure runs correctly
                raise HTTPException(status_code=500, detail="Missing Task Summary result set.")

            task_summary_row = cursor.fetchone()
            cols_2 = [col[0] for col in cursor.description]
            task_summary = dict(zip(cols_2, task_summary_row)) if task_summary_row else {"total_tasks": 0,
                                                                                         "completed_tasks": 0}

            # --- Result Set 3: Team Members Progress (Multiple Rows) ---
            if not cursor.nextset():
                raise HTTPException(status_code=500, detail="Missing Team Progress result set.")

            rows_3 = cursor.fetchall()
            cols_3 = [col[0] for col in cursor.description]
            team_progress = [dict(zip(cols_3, row)) for row in rows_3]

            # --- Result Set 4: Project Attachments List (Multiple Rows) ---
            if not cursor.nextset():
                raise HTTPException(status_code=500, detail="Missing Attachments result set.")

            rows_4 = cursor.fetchall()
            cols_4 = [col[0] for col in cursor.description]
            attachments = [dict(zip(cols_4, row)) for row in rows_4]

            # 3. Compile the final structured response
            return {
                "summary": summary,
                "task_summary": task_summary,
                "team_progress": team_progress,
                "attachments": attachments
            }

    except HTTPException as e:
        # Re-raise explicit HTTP exceptions
        raise e
    except Exception as error:
        # Log the error here
        # Raise an unexpected error with a 500 status code
        raise HTTPException(status_code=500,
                            detail=f"An unexpected error occurred: {type(error).__name__}: {str(error)}")


@router.get("/project/{project_id}/team")
def get_project_team(
    project_id: int,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Get all team members for a project"""
    try:
        # Check if user is a member of the project
        member = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == project_id,
            ProjectMembers.user_id == current_user_id
        ).first()
        
        if not member:
            raise HTTPException(status_code=403, detail="Not a member of this project")
        
        # Get all project members with user info
        members = db.query(ProjectMembers, User).join(
            User, ProjectMembers.user_id == User.user_id
        ).filter(
            ProjectMembers.project_id == project_id
        ).all()
        
        result = []
        for pm, user in members:
            result.append({
                "user_id": user.user_id,
                "full_name": user.full_name,
                "email": user.email,
                "role": pm.role,
                "can_edit": pm.can_edit,
                "can_delete": pm.can_delete,
                "can_invite": pm.can_invite
            })
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch team members: {str(e)}")


@router.put("/{project_id}/member/{user_id}")
def update_project_member(
    project_id: int,
    user_id: int,
    update: ProjectMemberUpdate,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Update a member's role/permissions. Only project admins can perform this."""
    try:
        # Check caller is admin for this project
        caller_pm = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == project_id,
            ProjectMembers.user_id == current_user_id
        ).first()

        if not caller_pm or (hasattr(caller_pm.role, 'value') and caller_pm.role.value != 'admin'):
            raise HTTPException(status_code=403, detail="Only project admins can update member permissions")

        pm = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == project_id,
            ProjectMembers.user_id == user_id
        ).first()

        if not pm:
            raise HTTPException(status_code=404, detail="Project member not found")

        # Apply updates
        if update.role:
            from models import MemberRole
            try:
                pm.role = MemberRole(update.role)
            except Exception:
                pass
        if update.can_edit is not None:
            pm.can_edit = update.can_edit
        if update.can_delete is not None:
            pm.can_delete = update.can_delete
        if update.can_invite is not None:
            pm.can_invite = update.can_invite

        db.commit()
        db.refresh(pm)

        return {
            "message": "Member updated",
            "member": {
                "project_id": pm.project_id,
                "user_id": pm.user_id,
                "role": pm.role.value if hasattr(pm.role, 'value') else str(pm.role),
                "can_edit": pm.can_edit,
                "can_delete": pm.can_delete,
                "can_invite": pm.can_invite
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{project_id}/member/{user_id}")
def remove_project_member(
    project_id: int,
    user_id: int,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Remove a member from a project. Only admins can remove others."""
    try:
        caller_pm = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == project_id,
            ProjectMembers.user_id == current_user_id
        ).first()

        # Allow user to remove self OR admins to remove others
        if current_user_id != user_id:
            if not caller_pm or (hasattr(caller_pm.role, 'value') and caller_pm.role.value != 'admin'):
                raise HTTPException(status_code=403, detail="Only project admins can remove other members")

        pm = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == project_id,
            ProjectMembers.user_id == user_id
        ).first()

        if not pm:
            raise HTTPException(status_code=404, detail="Project member not found")

        db.delete(pm)
        db.commit()

        return {"message": "Member removed"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))