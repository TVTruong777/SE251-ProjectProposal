from datetime import datetime
from fastapi import APIRouter, status
from pydantic import BaseModel
from databases import db_dependency
from models import Message, User, Attachment, MessageAttachment

router = APIRouter(prefix="/api/message", tags=["Message"])

class MessageCreate(BaseModel):
    project_id: int
    user_id: int
    content: str
    attachment_ids: list[int] = []  # List of attachment IDs

class MessageSent(BaseModel):
    sender_id: str
    sender_name: str
    sender_avatar_url: str
    sender_color_theme: str
    sent_at: datetime
    content: str


def get_sender_info(sender_id: str, db: db_dependency):
    user_db = db.query(User).filter(User.user_id == sender_id).first()

    return {
        "full_name": user_db.full_name,
        "avatar_url": user_db.avatar_url
    } if user_db else None

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_message(message: MessageCreate, db: db_dependency):
    message_data = message.model_dump()
    attachment_ids = message_data.pop('attachment_ids', [])
    
    db_message = Message(**message_data)
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    
    # Link attachments to this message via junction table
    for attachment_id in attachment_ids:
        message_attachment = MessageAttachment(
            message_id=db_message.message_id,
            attachment_id=attachment_id
        )
        db.add(message_attachment)
    
    db.commit()
    
    return db_message

@router.get("/{project_id}", status_code=status.HTTP_200_OK)
def get_message_history(project_id: int, db: db_dependency):
    message_list = (
        db.query(Message)
        .filter(Message.project_id == project_id)
        .order_by(Message.sent_at.asc())
        .all()
    )

    if not message_list:
        return {"messages": []}

    message_history = []

    for message in message_list:
        sender_info = get_sender_info(message.user_id, db)
        
        # Get attachments for this specific message via junction table
        message_attachments = (
            db.query(Attachment)
            .join(MessageAttachment, MessageAttachment.attachment_id == Attachment.attachment_id)
            .filter(MessageAttachment.message_id == message.message_id)
            .all()
        )

        message_history.append({
            "message_id": message.message_id,
            "sender_id": message.user_id,
            "sender_name": sender_info["full_name"] if sender_info else None,
            "sender_avatar_url": sender_info["avatar_url"] if sender_info else None,
            "sent_at": message.sent_at,
            "content": message.content,
            "attachments": [{
                "id": att.attachment_id,
                "name": att.name,
                "file_type": att.file_type,
                "file_url": att.file_url,
                "file_size": att.file_size
            } for att in message_attachments]
        })

    return message_history

@router.delete("/{message_id}", status_code=status.HTTP_200_OK)
def delete_message(message_id: int, db: db_dependency):
    message = db.query(Message).filter(Message.message_id == message_id).first()
    
    if not message:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Delete associated message attachments first
    db.query(MessageAttachment).filter(MessageAttachment.message_id == message_id).delete()
    
    # Delete the message
    db.delete(message)
    db.commit()
    
    return {"message": "Message deleted successfully"}
