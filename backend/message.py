from datetime import datetime
from fastapi import APIRouter, status
from pydantic import BaseModel
from databases import db_dependency
from models import Message, User

router = APIRouter(prefix="/api/message", tags=["Message"])

class MessageCreate(BaseModel):
    project_id: int
    user_id: int
    content: str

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
    db_message = Message(**message.model_dump())
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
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

        message_history.append({
            "sender_id": message.user_id,
            "sender_name": sender_info["full_name"] if sender_info else None,
            "sender_avatar_url": sender_info["avatar_url"] if sender_info else None,
            "sent_at": message.sent_at,
            "content": message.content
        })

    return message_history
