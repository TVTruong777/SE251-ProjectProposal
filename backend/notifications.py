from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

from databases import db_dependency
from models import Notification, NotificationType
from users import get_current_user_id

router = APIRouter(prefix="/api/notification", tags=["Notification"])


# ====================================================================
# SCHEMAS
# ====================================================================

class NotificationResponse(BaseModel):
    notification_id: int
    user_id: int
    type: str
    title: str
    message: Optional[str]
    is_read: bool
    created_at: datetime
    read_at: Optional[datetime]
    related_project_id: Optional[int]
    related_task_id: Optional[int]

    class Config:
        from_attributes = True


class NotificationCreate(BaseModel):
    user_id: int
    type: str
    title: str
    message: Optional[str] = None
    related_project_id: Optional[int] = None
    related_task_id: Optional[int] = None


# ====================================================================
# ENDPOINTS
# ====================================================================

@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id),
    limit: int = 50,
    unread_only: bool = False
):
    """Get notifications for the current user"""
    query = db.query(Notification).filter(
        Notification.user_id == current_user_id
    )
    
    if unread_only:
        query = query.filter(Notification.is_read == False)
    
    notifications = query.order_by(desc(Notification.created_at)).limit(limit).all()
    
    return [
        NotificationResponse(
            notification_id=n.notification_id,
            user_id=n.user_id,
            type=n.type.value if hasattr(n.type, 'value') else str(n.type),
            title=n.title,
            message=n.message,
            is_read=n.is_read,
            created_at=n.created_at,
            read_at=n.read_at,
            related_project_id=n.related_project_id,
            related_task_id=n.related_task_id
        )
        for n in notifications
    ]


@router.get("/unread-count")
async def get_unread_count(
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Get count of unread notifications"""
    count = db.query(Notification).filter(
        Notification.user_id == current_user_id,
        Notification.is_read == False
    ).count()
    
    return {"count": count}


@router.put("/{notification_id}/read")
async def mark_as_read(
    notification_id: int,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Mark a notification as read"""
    notification = db.query(Notification).filter(
        Notification.notification_id == notification_id,
        Notification.user_id == current_user_id
    ).first()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    notification.is_read = True
    notification.read_at = datetime.now()
    db.commit()
    
    return {"message": "Notification marked as read"}


@router.put("/read-all")
async def mark_all_as_read(
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Mark all notifications as read"""
    db.query(Notification).filter(
        Notification.user_id == current_user_id,
        Notification.is_read == False
    ).update({
        "is_read": True,
        "read_at": datetime.now()
    })
    db.commit()
    
    return {"message": "All notifications marked as read"}


@router.post("/", response_model=NotificationResponse)
async def create_notification(
    notification: NotificationCreate,
    db: db_dependency
):
    """Create a new notification"""
    try:
        notification_type = NotificationType(notification.type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid notification type: {notification.type}")
    
    db_notification = Notification(
        user_id=notification.user_id,
        type=notification_type,
        title=notification.title,
        message=notification.message,
        related_project_id=notification.related_project_id,
        related_task_id=notification.related_task_id,
        created_at=datetime.now()
    )
    
    db.add(db_notification)
    db.commit()
    db.refresh(db_notification)
    
    return NotificationResponse(
        notification_id=db_notification.notification_id,
        user_id=db_notification.user_id,
        type=db_notification.type.value,
        title=db_notification.title,
        message=db_notification.message,
        is_read=db_notification.is_read,
        created_at=db_notification.created_at,
        read_at=db_notification.read_at,
        related_project_id=db_notification.related_project_id,
        related_task_id=db_notification.related_task_id
    )


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: int,
    db: db_dependency,
    current_user_id: int = Depends(get_current_user_id)
):
    """Delete a notification"""
    notification = db.query(Notification).filter(
        Notification.notification_id == notification_id,
        Notification.user_id == current_user_id
    ).first()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    db.delete(notification)
    db.commit()
    
    return {"message": "Notification deleted"}
