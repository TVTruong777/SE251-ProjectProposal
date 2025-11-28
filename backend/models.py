from sqlalchemy import Column, Integer, String, Date, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

class Submission(Base):
    __tablename__ = "Submissions"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("Tasks.id"), nullable=False)
    submitted_at = Column(Date, nullable=False)
    status = Column(String(20), nullable=False)
    comment = Column(Text)
    feedback = Column(Text)

    task = relationship("Task", back_populates="submissions")

class Task(Base):
    __tablename__ = "Tasks"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)

    submissions = relationship("Submission", back_populates="task")
