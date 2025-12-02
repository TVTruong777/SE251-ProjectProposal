from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from databases import get_db
from sqlalchemy.orm import Session

from models import Message

router = APIRouter(prefix="/message", tags=["Message"])

class MessageCreate(BaseModel):
    project_id: int
    user_id: int
    content: str

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_message(message: MessageCreate, db: Session = Depends(get_db)):
    db_message = Message(**message.model_dump())
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    return db_message

@router.get("/{project_id}", status_code=status.HTTP_200_OK)
def get_message_history(project_id: int, db: Session = Depends(get_db)):
    message_list = db.query(Message).filter(Message.project_id == project_id).all()
    if not message_list:
        return {"messages": []}
    return message_list