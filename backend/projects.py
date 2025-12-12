from datetime import datetime, date
from typing import Optional, List, Union
from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from decimal import Decimal
from typing import List
from sqlalchemy.orm import Session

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

class ProjectDetailsResponse(BaseModel):
    summary: dict
    task_summary: dict
    team_progress: list
    attachments: list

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

@router.get("/get_my_project", status_code=status.HTTP_200_OK)
def get_my_project(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    user_info = get_user_info(current_user_id, db)
    projects = db.query(Project).filter(Project.created_by == user_info.user_id).all()
    if not projects:
        return []

    return projects

@router.get("/get_joined_project", status_code=status.HTTP_200_OK)
def get_joined_project(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    try:
        query = text("CALL GetProjectsUserIsMemberNotCreator(:p_user_id)")
        result = db.execute(query, {"p_user_id": current_user_id})

        rows = result.fetchall()

        # Convert SQLAlchemy rows to dictionaries
        return [dict(row._mapping) for row in rows]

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