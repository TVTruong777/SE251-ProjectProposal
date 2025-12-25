from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
import os
import shutil

from databases import get_db
from models import Submission, Task, Attachment, ProjectMembers, SubmissionStatus
from users import get_current_user_id

router = APIRouter(prefix="/api/submission", tags=["Submission"])

class SubmissionResponse(BaseModel):
    submission_id: int
    task_id: int
    status: str
    comment: Optional[str]
    feedback: Optional[str]
    submitted_at: datetime
    reviewed_at: Optional[datetime]
    attachments: List[dict]

    class Config:
        from_attributes = True


@router.post("/task/{task_id}")
async def submit_task(
    task_id: int,
    comment: str = Form(...),
    files: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Submit a task with optional files"""
    try:
        print(f"DEBUG: Submit task {task_id} by user {current_user_id}")
        print(f"DEBUG: Comment: {comment}")
        print(f"DEBUG: Files count: {len(files)}")
        
        # Check if task exists and user is assignee
        task = db.query(Task).filter(Task.task_id == task_id).first()
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        print(f"DEBUG: Task found - assignee_id: {task.assignee_id}")
        
        if task.assignee_id != current_user_id:
            raise HTTPException(status_code=403, detail="Not authorized to submit this task")
        
        # Check if already submitted
        existing_submission = db.query(Submission).filter(Submission.task_id == task_id).first()
        if existing_submission:
            raise HTTPException(status_code=400, detail="Task already has a submission")
        
        # Create submission
        submission = Submission(
            task_id=task_id,
            status=SubmissionStatus.submitted,
            comment=comment,
            submitted_at=datetime.now()
        )
        db.add(submission)
        db.flush()
        
        print(f"DEBUG: Submission created with id: {submission.submission_id}")
        
        # Handle file uploads
        upload_dir = "uploads/submissions"
        os.makedirs(upload_dir, exist_ok=True)
        print(f"DEBUG: Upload directory: {upload_dir}")
        
        for file in files:
            if file.filename:
                print(f"DEBUG: Processing file: {file.filename}")
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                file_extension = os.path.splitext(file.filename)[1]
                unique_filename = f"submission_{submission.submission_id}_{timestamp}_{file.filename}"
                file_path = os.path.join(upload_dir, unique_filename)

                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(file.file, buffer)

                # Normalize URL to use forward slashes
                url_path = "/" + file_path.replace(os.sep, "/")

                attachment = Attachment(
                    name=file.filename,
                    file_type=file.content_type or "application/octet-stream",
                    file_size=os.path.getsize(file_path),
                    file_url=url_path,
                    uploaded_by=current_user_id,
                    submission_id=submission.submission_id
                )
                db.add(attachment)
        
        db.commit()
        db.refresh(submission)
        
        print(f"DEBUG: Submission successful!")
        
        return {
            "message": "Task submitted successfully",
            "submission_id": submission.submission_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to submit task: {str(e)}")


@router.get("/task/{task_id}")
def get_task_submission(
    task_id: int,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Get submission for a task"""
    try:
        submission = db.query(Submission).filter(Submission.task_id == task_id).first()
        
        if not submission:
            return None
        
        # Get attachments
        attachments = db.query(Attachment).filter(
            Attachment.submission_id == submission.submission_id
        ).all()
        
        return {
            "submission_id": submission.submission_id,
            "task_id": submission.task_id,
            "status": submission.status.value,
            "comment": submission.comment,
            "feedback": submission.feedback,
            "submitted_at": submission.submitted_at,
            "reviewed_at": submission.reviewed_at,
            "attachments": [{
                "attachment_id": att.attachment_id,
                "name": att.name,
                "file_type": att.file_type,
                "file_size": att.file_size,
                "file_url": att.file_url
            } for att in attachments]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get submission: {str(e)}")


@router.put("/{submission_id}/review")
def review_submission(
    submission_id: int,
    status: str = Form(...),  # approved/rejected
    feedback: str = Form(default=""),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Approve or reject a submission (admin/project owner only)"""
    try:
        submission = db.query(Submission).filter(
            Submission.submission_id == submission_id
        ).first()
        
        if not submission:
            raise HTTPException(status_code=404, detail="Submission not found")
        
        # Check if user has permission (is project admin or task assigner)
        task = db.query(Task).filter(Task.task_id == submission.task_id).first()
        
        member = db.query(ProjectMembers).filter(
            ProjectMembers.project_id == task.project_id,
            ProjectMembers.user_id == current_user_id
        ).first()
        
        if not member or member.role not in ['admin', 'editor']:
            raise HTTPException(status_code=403, detail="Not authorized to review submissions")
        
        # Update submission
        if status == "approved":
            submission.status = SubmissionStatus.approved
            # Mark task as completed
            task.status = "completed"
        elif status == "rejected":
            submission.status = SubmissionStatus.rejected
        else:
            raise HTTPException(status_code=400, detail="Invalid status")
        
        submission.feedback = feedback
        submission.reviewed_at = datetime.now()
        
        db.commit()
        
        return {
            "message": f"Submission {status}",
            "submission_id": submission_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to review submission: {str(e)}")


@router.delete("/{submission_id}")
def delete_submission(
    submission_id: int,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Delete a submission (only if submitted, not reviewed yet)"""
    try:
        submission = db.query(Submission).filter(
            Submission.submission_id == submission_id
        ).first()
        
        if not submission:
            raise HTTPException(status_code=404, detail="Submission not found")
        
        # Check if user is the task assignee
        task = db.query(Task).filter(Task.task_id == submission.task_id).first()
        if task.assignee_id != current_user_id:
            raise HTTPException(status_code=403, detail="Not authorized to delete this submission")
        
        # Only allow deletion if not reviewed yet
        if submission.status != SubmissionStatus.submitted:
            raise HTTPException(status_code=400, detail="Cannot delete reviewed submission")
        
        # Delete attachments first
        attachments = db.query(Attachment).filter(
            Attachment.submission_id == submission_id
        ).all()
        
        for att in attachments:
            # Delete physical file
            if os.path.exists(att.file_url.lstrip('/')):
                os.remove(att.file_url.lstrip('/'))
            db.delete(att)
        
        db.delete(submission)
        db.commit()
        
        return {"message": "Submission deleted"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete submission: {str(e)}")
