from datetime import datetime, date
from typing import Optional, List

from sqlalchemy import (
    Column, Integer, String, Text, Date, DateTime, Boolean, ForeignKey,
    Enum, DECIMAL, BigInteger
)
from sqlalchemy.orm import declarative_base, relationship
import enum

Base = declarative_base()

# ====================================================================
# ENUM DEFINITIONS
# ====================================================================

class ProjectStatus(enum.Enum):
    active = "active"
    on_hold = "on_hold"
    completed = "completed"

class MemberRole(enum.Enum):
    admin = "admin"
    editor = "editor"
    viewer = "viewer"

class TaskPriority(enum.Enum):
    high = "high"
    medium = "medium"
    low = "low"

class TaskStatus(enum.Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"

class SubmissionStatus(enum.Enum):
    submitted = "submitted"
    approved = "approved"
    rejected = "rejected"
    revision_requested = "revision_requested"

class InvitationStatus(enum.Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"

class NotificationType(enum.Enum):
    new_task = "new_task"
    deadline = "deadline"
    invitation = "invitation"
    submission = "submission"
    comment = "comment"
    mention = "mention"
    update = "update"
    other = "other"

# ====================================================================
# USER
# ====================================================================

class User(Base):
    __tablename__ = "User"

    user_id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False, index=True)
    avatar_url = Column(String(500))
    job_title = Column(String(100))
    phone = Column(String(20))
    location = Column(String(255))
    bio = Column(Text)
    join_date = Column(DateTime, default=datetime.now)

    # Relationships
    created_projects = relationship("Project", back_populates="creator")
    assigned_tasks = relationship("Task", foreign_keys="Task.assignee_id", back_populates="assignee")
    given_tasks = relationship("Task", foreign_keys="Task.assigned_by", back_populates="assigner")
    attachments = relationship("Attachment", back_populates="uploader")
    messages = relationship("Message", back_populates="sender")
    notifications = relationship("Notification", back_populates="user")

# ====================================================================
# PROJECT
# ====================================================================

class Project(Base):
    __tablename__ = "Project"

    project_id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    status = Column(Enum(ProjectStatus), default=ProjectStatus.active)
    progress_percent = Column(DECIMAL(5, 2), default=0.0)
    deadline = Column(Date)

    created_by = Column(Integer, ForeignKey("User.user_id"), nullable=False)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)

    # Relationships
    creator = relationship("User", back_populates="created_projects")
    members = relationship("ProjectMembers", back_populates="project", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    attachments = relationship("Attachment", back_populates="project", cascade="all, delete-orphan")
    invitations = relationship("Invitation", back_populates="project", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="project", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="related_project", cascade="all, delete-orphan")

# ====================================================================
# PROJECT MEMBERS
# ====================================================================

class ProjectMembers(Base):
    __tablename__ = "ProjectMembers"

    project_id = Column(Integer, ForeignKey("Project.project_id"), primary_key=True)
    user_id = Column(Integer, ForeignKey("User.user_id"), primary_key=True)

    role = Column(Enum(MemberRole), default=MemberRole.viewer)
    initials = Column(String(5))
    color_theme = Column(String(7), default="#3B82F6")
    can_edit = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)
    can_invite = Column(Boolean, default=False)
    joined_at = Column(DateTime, default=datetime.now)

    # Relationships
    project = relationship("Project", back_populates="members")
    user = relationship("User")

# ====================================================================
# TASK
# ====================================================================

class Task(Base):
    __tablename__ = "Task"

    task_id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("Project.project_id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    priority = Column(Enum(TaskPriority), default=TaskPriority.medium)
    status = Column(Enum(TaskStatus), default=TaskStatus.pending)
    due_date = Column(DateTime)

    assigned_by = Column(Integer, ForeignKey("User.user_id"))
    assignee_id = Column(Integer, ForeignKey("User.user_id"))

    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)

    # Relationships
    project = relationship("Project", back_populates="tasks")
    submission = relationship("Submission", back_populates="task", uselist=False)
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_tasks")
    assigner = relationship("User", foreign_keys=[assigned_by], back_populates="given_tasks")
    notifications = relationship("Notification", back_populates="related_task")

# ====================================================================
# SUBMISSION
# ====================================================================

class Submission(Base):
    __tablename__ = "Submission"

    submission_id = Column(Integer, primary_key=True)
    task_id = Column(Integer, ForeignKey("Task.task_id"), unique=True, nullable=False)

    submitted_at = Column(DateTime, default=datetime.now)
    status = Column(Enum(SubmissionStatus), default=SubmissionStatus.submitted)
    comment = Column(Text)
    feedback = Column(Text)
    reviewed_at = Column(DateTime)

    # Relationships
    task = relationship("Task", back_populates="submission")
    attachments = relationship("Attachment", back_populates="submission")

# ====================================================================
# ATTACHMENT
# ====================================================================

class Attachment(Base):
    __tablename__ = "Attachment"

    attachment_id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    file_type = Column(String(50))
    file_size = Column(BigInteger)
    file_url = Column(String(500), nullable=False)

    uploaded_by = Column(Integer, ForeignKey("User.user_id"), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.now)

    project_id = Column(Integer, ForeignKey("Project.project_id"))
    submission_id = Column(Integer, ForeignKey("Submission.submission_id"))

    # Relationships
    uploader = relationship("User", back_populates="attachments")
    project = relationship("Project", back_populates="attachments")
    submission = relationship("Submission", back_populates="attachments")

# ====================================================================
# INVITATION
# ====================================================================

class Invitation(Base):
    __tablename__ = "Invitation"

    invitation_id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("Project.project_id"), nullable=False)
    invited_by = Column(Integer, ForeignKey("User.user_id"), nullable=False)

    invited_email = Column(String(255), nullable=False)
    target_role = Column(Enum(MemberRole), default=MemberRole.viewer)
    status = Column(Enum(InvitationStatus), default=InvitationStatus.pending)

    invited_at = Column(DateTime, default=datetime.now)
    responded_at = Column(DateTime)
    invitation_token = Column(String(255), unique=True)

    # Relationships
    project = relationship("Project", back_populates="invitations")
    inviter = relationship("User")

# ====================================================================
# NOTIFICATION
# ====================================================================

class Notification(Base):
    __tablename__ = "Notification"

    notification_id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("User.user_id"), nullable=False)

    type = Column(Enum(NotificationType), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text)
    is_read = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.now)
    read_at = Column(DateTime)

    related_project_id = Column(Integer, ForeignKey("Project.project_id"))
    related_task_id = Column(Integer, ForeignKey("Task.task_id"))

    # Relationships
    user = relationship("User", back_populates="notifications")
    related_project = relationship("Project", back_populates="notifications")
    related_task = relationship("Task", back_populates="notifications")

# ====================================================================
# MESSAGE
# ====================================================================

class Message(Base):
    __tablename__ = "Message"

    message_id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("Project.project_id"), nullable=False)
    user_id = Column(Integer, ForeignKey("User.user_id"), nullable=False)

    content = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    sent_at = Column(DateTime, default=datetime.now)

    # Relationships
    project = relationship("Project", back_populates="messages")
    sender = relationship("User", back_populates="messages")
    attachments = relationship("MessageAttachment", back_populates="message")


# ====================================================================
# MESSAGE ATTACHMENT (Junction Table)
# ====================================================================

class MessageAttachment(Base):
    __tablename__ = "MessageAttachment"

    id = Column(Integer, primary_key=True)
    message_id = Column(Integer, ForeignKey("Message.message_id"), nullable=False)
    attachment_id = Column(Integer, ForeignKey("Attachment.attachment_id"), nullable=False)
    
    # Relationships
    message = relationship("Message", back_populates="attachments")
    attachment = relationship("Attachment")


# ====================================================================
# PASSWORD RESET TOKENS
# ====================================================================

class PasswordReset(Base):
    __tablename__ = "PasswordReset"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("User.user_id"), nullable=False)
    token = Column(String(255), nullable=False, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.now)
    expires_at = Column(DateTime)
    used = Column(Boolean, default=False)

    user = relationship("User")
