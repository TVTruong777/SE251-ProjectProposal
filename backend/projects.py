from datetime import datetime
from typing import Optional

from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from databases import db_dependency
from models import Project, User, ProjectMembers
from users import get_current_user_id, get_user_info

router = APIRouter(prefix="/api/project", tags=["Project"])

class ProjectCreate(BaseModel):
    name: str
    description: str
    deadline: datetime
    created_by: Optional[int] = None

class ProjectMemberCreate(BaseModel):
    project_id: int
    user_id: int
    role: Optional[str] = None
    can_edit: Optional[bool] = False
    can_delete: Optional[bool] = False
    can_invite: Optional[bool] = False

def create_project_member(project_member: ProjectMemberCreate, db: db_dependency):
    db_project_member = ProjectMembers(**project_member.dict())
    db.add(db_project_member)
    db.commit()
    db.refresh(db_project_member)

    return db_project_member

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_project(
    project: ProjectCreate,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    user_info = get_user_info(current_user_id, db)
    project.created_by = user_info.user_id
    db_project = Project(**project.dict())
    db.add(db_project)
    db.commit()
    db.refresh(db_project)

    create_project_member(ProjectMemberCreate(
        project_id=db_project.project_id,
        user_id=user_info.user_id,
        role="admin",
        can_edit=True,
        can_delete=True,
        can_invite=True,
    ), db)

    return db_project

@router.get("/", status_code=status.HTTP_200_OK)
def get_my_project(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    user_info = get_user_info(current_user_id, db)
    projects = db.query(Project).filter(Project.created_by == user_info.user_id).all()
    if not projects:
        raise HTTPException(status_code=404, detail="Project not found")

    return projects

@router.get("/get_all_users", status_code=status.HTTP_200_OK)
def get_all_users(db: db_dependency):
    users_list = []
    users = db.query(User).all()

    for user in users:
        users_list.append({
            "full_name": user.full_name,
            "email": user.email,
            "avatar_url": user.avatar_url
        })

    return users_list