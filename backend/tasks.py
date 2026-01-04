from datetime import datetime, timezone
from typing import Optional, Literal

from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text

from databases import db_dependency
from models import Project, User, ProjectMembers, Task
from users import get_current_user_id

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

class TaskCreate(BaseModel):
    project_id: int
    title: str
    description: Optional[str] = None
    priority: Literal["high", "medium", "low"] = "medium"
    assignee_id: Optional[int] = None
    due_date: Optional[datetime] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assignee_id: Optional[int] = None
    due_date: Optional[datetime] = None

@router.post("/", status_code=201)
def create_task(task: TaskCreate, db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    # Only project members can create task
    member = db.query(ProjectMembers).filter(
        ProjectMembers.project_id == task.project_id,
        ProjectMembers.user_id == current_user_id
    ).first()
    if not member:
        raise HTTPException(status_code=403, detail="Not a project member")
    new_task = Task(
        project_id=task.project_id,
        title=task.title,
        description=task.description,
        priority=task.priority,
        status="pending",
        assigned_by=current_user_id,
        assignee_id=task.assignee_id,
        due_date=task.due_date,
        created_at=datetime.now(),
        updated_at=datetime.now()
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return {"message": "Task created", "task_id": new_task.task_id}

@router.put("/{task_id}")
def update_task(task_id: int, task: TaskUpdate, db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    t = db.query(Task).filter(Task.task_id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    # Only assignee or assigner or project admin can update
    member = db.query(ProjectMembers).filter(
        ProjectMembers.project_id == t.project_id,
        ProjectMembers.user_id == current_user_id
    ).first()

    is_admin = member and member.role == 'admin'
    is_assignee = t.assignee_id == current_user_id
    is_creator = t.assigned_by == current_user_id

    if not (is_admin or is_assignee or is_creator):
        raise HTTPException(status_code=403, detail="Not authorized to update this task")

    # Update fields
    update_data = task.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(t, field, value)

    t.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(t)
    return {"message": "Task updated", "task_id": t.task_id}

@router.delete("/{task_id}")
def delete_task(task_id: int, db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    t = db.query(Task).filter(Task.task_id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    # Only assigner or project admin can delete
    member = db.query(ProjectMembers).filter(
        ProjectMembers.project_id == t.project_id,
        ProjectMembers.user_id == current_user_id
    ).first()
    if not member or (hasattr(member.role, 'value') and member.role.value != 'admin'):
        raise HTTPException(status_code=403, detail="Not authorized to delete task")
    db.delete(t)
    db.commit()
    return {"message": "Task deleted"}

@router.get("/get_upcoming_tasks")
def get_upcoming_tasks(db: db_dependency, current_user_id: int = Depends(get_current_user_id)):
    try:
        query = text ("CALL GetUserUpcomingTasks(:user_id)")
        result = db.execute(query, {"user_id": current_user_id})
        upcoming_tasks = []
        for row in result:
            upcoming_tasks.append({
                "id": row.task_id,  # Matches task.id
                "title": row.title,  # Matches task.title
                "project": row.project_name,  # Matches task.project
                "priority": row.priority,  # Matches task.priority
                "dueDate": row.due_date,  # Matches task.dueDate
                "status": row.status  # Matches task.status
            })

        return upcoming_tasks  # Return the list directly for the frontend state

    except Exception as e:
        print(f"Database Error: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch dashboard tasks")
