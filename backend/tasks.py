from datetime import datetime
from typing import Optional

from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text

from databases import db_dependency
from models import Project, User, ProjectMembers, Task
from users import get_current_user_id, get_user_info

router = APIRouter(prefix="/api/task", tags=["Task"])

@router.get("/projects/{project_id}/tasks", status_code=status.HTTP_200_OK)
def get_tasks_for_project(project_id: int, db: db_dependency):
    tasks = db.query(Task).filter(Task.project_id == project_id).all()
    if not tasks:
        # It's okay if a project has no tasks, return an empty list
        return []
    return tasks


@router.get("/project_list_with_tasks", status_code=status.HTTP_200_OK)
def get_my_project_with_tasks(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    try:
        conn = db.connection()
        cursor = conn.connection.cursor()

        # Call stored procedure to get projects user is involved in
        cursor.callproc("GetProjectsUserIsMemberNotCreator", [current_user_id])

        rows = None
        while True:
            result = cursor.fetchall()
            if result:
                rows = result
                break
            if not cursor.nextset():
                break

        cursor.close()

        if not rows:
            return []

        assigner_ids = set()
        for row in rows:
            project_id = row[0]
            tasks_for_project = db.query(Task).filter(
                Task.project_id == project_id,
                Task.assignee_id == current_user_id
            ).all()
            for task in tasks_for_project:
                assigner_ids.add(task.assigned_by)

        # --- 2. Fetch all required user data (Optimized single query) ---
        users_map = {
            user.user_id: user.full_name
            for user in db.query(User).filter(User.user_id.in_(assigner_ids)).all()
        }

        # Add a fallback for users not found, maybe the current user
        users_map[current_user_id] = users_map.get(current_user_id, "You")

        projects_with_tasks = []
        for row in rows:
            project_id = row[0]

            # --- UPDATED LOGIC: Fetch tasks assigned ONLY to the current user ---
            tasks_for_project = db.query(Task).filter(
                Task.project_id == project_id,
                Task.assignee_id == current_user_id  # <-- THE KEY ADDITION
            ).all()

            # Convert tasks to a serializable list
            task_list = [{
                "task_id": task.task_id,
                "title": task.title,
                "description": task.description,
                "assignee_id": task.assignee_id,  # Include for verification
                "priority": task.priority,
                "status": task.status,
                "assigned_by": users_map.get(task.assigned_by, f"User {task.assigned_by}"),
                "due_date": task.due_date,
            } for task in tasks_for_project]
            # --- END UPDATED LOGIC ---

            projects_with_tasks.append({
                "project_id": project_id,
                "name": row[1],
                "description": row[2],
                "status": row[3],
                "progress_percent": row[4],
                "deadline": row[5],
                "created_by": row[6],
                "role": row[7],
                "joined_at": row[8],
                "tasks": task_list  # This now contains only tasks assigned to the user
            })

        return projects_with_tasks

    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))