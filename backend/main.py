from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from database import get_db, engine
from models import Submission, Task
from models import Base

Base.metadata.create_all(bind=engine)
app = FastAPI()

@app.get("/")
def read_root():
    return {"message": "Server is running!"}

@app.get("/submissions")
def get_submissions(db: Session = Depends(get_db)):
    return db.query(Submission).all()
