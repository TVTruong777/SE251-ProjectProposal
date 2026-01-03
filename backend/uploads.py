from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Form
from fastapi.responses import FileResponse
from datetime import datetime
from pathlib import Path
import os
import shutil
from typing import List, Optional
from databases import db_dependency
from models import Attachment
from users import get_current_user_id

router = APIRouter(prefix="/api/upload", tags=["Upload"])

# Create uploads directory if it doesn't exist - use absolute path based on this file's location
UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Allowed file types
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
ALLOWED_FILE_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
}
ALLOWED_TYPES = ALLOWED_IMAGE_TYPES | ALLOWED_FILE_TYPES

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


@router.post("/file")
async def upload_file(
    file: UploadFile = File(...),
    project_id: Optional[int] = None,
    current_user_id: int = Depends(get_current_user_id)
):
    """Upload a file and store it in the database"""
    
    print(f"DEBUG: Upload request - project_id={project_id}, current_user_id={current_user_id}, file={file.filename}")
    
    # Get db session
    from databases import SessionLocal
    db = SessionLocal()
    
    try:
        # Validate file type
        print(f"DEBUG: File content type: {file.content_type}")
        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"File type {file.content_type} not allowed"
            )
    
        # Read file content
        contents = await file.read()
        file_size = len(contents)
        
        # Validate file size
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File size exceeds maximum allowed size of {MAX_FILE_SIZE / (1024*1024)}MB"
            )
        
        # Generate unique filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_filename = file.filename.replace(" ", "_")
        unique_filename = f"{timestamp}_{safe_filename}"
        file_path = UPLOAD_DIR / unique_filename
        
        # Save file
        try:
            with open(file_path, "wb") as f:
                f.write(contents)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
        
        # Create database record - attempt but don't fail the upload if DB is unavailable
        file_url = f"/api/upload/files/{unique_filename}"
        try:
            db_attachment = Attachment(
                name=file.filename,
                file_type=file.content_type,
                file_size=file_size,
                file_url=file_url,
                uploaded_by=current_user_id,
                project_id=project_id,
                uploaded_at=datetime.now()
            )

            db.add(db_attachment)
            db.commit()
            db.refresh(db_attachment)

            return {
                "attachment_id": db_attachment.attachment_id,
                "name": db_attachment.name,
                "file_type": db_attachment.file_type,
                "file_size": db_attachment.file_size,
                "file_url": db_attachment.file_url,
                "uploaded_at": db_attachment.uploaded_at
            }
        except Exception as e:
            # Log error and return the file URL so frontend can continue
            print(f"WARNING: Failed to persist attachment to DB: {e}")
            return {
                "file_url": file_url,
                "warning": "file saved on disk but DB insert failed"
            }
    finally:
        db.close()


@router.get("/files/{filename}")
async def get_file(filename: str):
    """Retrieve an uploaded file"""
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Get the original filename from database if possible, otherwise use the stored filename
    return FileResponse(
        file_path,
        media_type='application/octet-stream',
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


@router.get("/download/{attachment_id}")
async def download_file(attachment_id: int, db: db_dependency):
    """Download a file by attachment ID"""
    attachment = db.query(Attachment).filter(
        Attachment.attachment_id == attachment_id
    ).first()
    
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    # Extract filename from URL
    filename = attachment.file_url.split("/")[-1]
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on server")
    
    return FileResponse(
        file_path,
        media_type='application/octet-stream',
        filename=attachment.name,
        headers={
            "Content-Disposition": f'attachment; filename="{attachment.name}"'
        }
    )


@router.delete("/file/{attachment_id}")
async def delete_file(
    attachment_id: int,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Delete an uploaded file"""
    attachment = db.query(Attachment).filter(
        Attachment.attachment_id == attachment_id
    ).first()
    
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    # Check if user has permission to delete (owner or uploader)
    if attachment.uploaded_by != current_user_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this file")
    
    # Extract filename from URL
    filename = attachment.file_url.split("/")[-1]
    file_path = UPLOAD_DIR / filename
    
    # Delete file from filesystem
    if file_path.exists():
        os.remove(file_path)
    
    # Delete from database
    db.delete(attachment)
    db.commit()
    
    return {"message": "File deleted successfully"}
