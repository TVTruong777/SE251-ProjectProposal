from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from databases import get_db, engine

from auth import router as auth_router
from users import router as user_router
from message import router as message_router
from projects import router as project_router
from invitations import router as invitations_router
from chatbot import router as chatbot_router
from tasks import router as task_router
from uploads import router as upload_router
from notifications import router as notification_router
from submissions import router as submission_router


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],  # frontend dev origins (vite)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(message_router)
app.include_router(project_router)
app.include_router(invitations_router)
app.include_router(chatbot_router)
app.include_router(task_router)
app.include_router(upload_router)
app.include_router(notification_router)
app.include_router(submission_router)

@app.get("/")
def read_root():
    return {"message": "Server is running!"}

