from datetime import datetime
from fastapi import APIRouter, status, WebSocket, WebSocketDisconnect, Depends, HTTPException
from pydantic import BaseModel, Field
from users import get_current_user_id
from databases import db_dependency, get_db
from models import Message, User
from typing import List, Optional, Union
import json
from sqlalchemy.orm import Session

router = APIRouter(prefix="/api/message", tags=["Message"])

def to_camel(string):
    """Converts snake_case string to camelCase string"""
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

class CamelCaseModel(BaseModel):
    class Config:
        alias_generator = to_camel
        populate_by_name = True

class MessageCreate(BaseModel):
    project_id: int
    user_id: int
    content: str

class MessageSent(CamelCaseModel):
    sender_id: int
    sender_name: str
    sender_avatar_url: Optional[str] = None
    sender_color_theme: str = Field(default="default")
    sent_at: datetime
    content: str

class MessageHistoryItem(CamelCaseModel):
    sender_id: int
    sender_name: Optional[str] = None
    sender_avatar_url: Optional[str] = None
    sent_at: datetime
    content: str

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, List[WebSocket]] = {}

    async def connect(self, project_id: int, websocket: WebSocket):
        await websocket.accept()
        if project_id not in self.active_connections:
            self.active_connections[project_id] = []
        self.active_connections[project_id].append(websocket)

    def disconnect(self, project_id: int, websocket: WebSocket):
        if project_id in self.active_connections:
            try:
                self.active_connections[project_id].remove(websocket)
                if not self.active_connections[project_id]:
                    del self.active_connections[project_id]
            except ValueError:
                pass

    async def broadcast(self, project_id: int, message: str):
        if project_id in self.active_connections:
            to_remove = []
            for connection in list(self.active_connections[project_id]):
                try:
                    await connection.send_text(message)
                except Exception:
                    to_remove.append(connection)
            for c in to_remove:
                self.disconnect(project_id, c)

    async def close(self):
        for project_id in list(self.active_connections.keys()):
            for connection in self.active_connections[project_id]:
                await connection.close()
            del self.active_connections[project_id]


manager = ConnectionManager()

def get_sender_info_dict(user_id: int, db: Session) -> Optional[dict]:
    """Fetches required user info as a dictionary for the message history route."""
    user_db = db.query(User).filter(User.user_id == user_id).first()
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

@router.get("/{project_id}", status_code=status.HTTP_200_OK, response_model=List[MessageHistoryItem])
def get_message_history(project_id: int, db: db_dependency):
    message_list = (
        db.query(Message)
        .filter(Message.project_id == project_id)
        .order_by(Message.sent_at.asc())
        .all()
    )

    if not message_list:
        # Returning an empty list of MessageHistoryItem is the correct response for this model
        return []

    message_history = []

    for message in message_list:
        # Uses the dictionary-returning helper
        sender_info = get_sender_info_dict(message.user_id, db)

        message_history.append({
            "sender_id": message.user_id,
            "sender_name": sender_info["full_name"] if sender_info else None,
            "sender_avatar_url": sender_info["avatar_url"] if sender_info else None,
            "sent_at": message.sent_at,
            "content": message.content
        })

    return message_history

@router.get("/get_sender_info_for_broadcast/{user_id}")
def get_sender_info_for_broadcast(user_id: int, db: db_dependency) -> Optional[dict]:
    """Fetches required user info as a dictionary for the broadcast message."""
    user_db = db.query(User).filter(User.user_id == user_id).first()
    return {
        "sender_name": user_db.full_name,
        "sender_avatar_url": user_db.avatar_url,
        "sender_color_theme": "default"
    } if user_db else None

def get_current_user_id_from_ws(websocket: WebSocket) -> int:
    """
    Extracts the session_id from the 'session_id' query parameter and
    uses the existing authentication logic to verify the user.
    """
    session_id = websocket.query_params.get("session_id")

    if not session_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session ID not provided in WebSocket URL parameter."
        )

    try:
        user_id = get_current_user_id(session_id=session_id)
        return user_id

    except HTTPException as e:
        raise e
    except Exception as e:
        print(f"Auth error during WS: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed during session check."
        )

@router.websocket("/ws/chat/{project_id}")
async def web_socket_endpoint(
        db: db_dependency ,
        project_id: int,
        websocket: WebSocket,
        current_user_id: int = Depends(get_current_user_id_from_ws)
):
    # 1. Connect the user to the connection manager
    await manager.connect(project_id, websocket)

    try:
        # Keep the connection open to listen for incoming messages
        while True:
            # 2. Receive data from the user
            data = await websocket.receive_text()

            message_content = data

            # Check for empty/invalid message
            if not message_content or not isinstance(message_content, str):
                continue

            # Create the data structure for database save
            message_create_data = MessageCreate(
                project_id=project_id,
                user_id=current_user_id,
                content=message_content
            )

            # --- Saving the message to the database (Equivalent to create_message) ---
            db_message = Message(**message_create_data.model_dump())
            db.add(db_message)
            db.commit()
            db.refresh(db_message)

            # --- Prepare the message for broadcast ---

            # Get sender info for the broadcast message
            sender_info = get_sender_info_for_broadcast(current_user_id, db)

            # Use the MessageSent Pydantic model to ensure consistency
            broadcast_message = MessageSent(
                sender_id=current_user_id,
                sender_name=sender_info["sender_name"] if sender_info else "Unknown User",
                sender_avatar_url=sender_info["sender_avatar_url"] if sender_info else None,
                sender_color_theme=sender_info["sender_color_theme"] if sender_info else "default",
                sent_at=db_message.sent_at,  # Use the database timestamp
                content=db_message.content
            )

            # Convert the Pydantic model to a JSON string for broadcasting
            broadcast_json = broadcast_message.model_dump_json(by_alias=True, exclude_none=True)

            # 3. Broadcast the message to all connected clients in the project
            await manager.broadcast(project_id, broadcast_json)

    # 4. Handle disconnection
    except WebSocketDisconnect:
        manager.disconnect(project_id, websocket)
    finally:
        db.close()