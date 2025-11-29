from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, ForeignKey, CheckConstraint, UniqueConstraint, \
    Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import ENUM, BIGINT, SMALLINT
import enum

Base = declarative_base()


# Enum types
class ProjectStatusEnum(enum.Enum):
    active = "active"
    on_hold = "on-hold"
    completed = "completed"


class TaskStatusEnum(enum.Enum):
    pending = "pending"
    in_progress = "in-progress"
    completed = "completed"


class TaskPriorityEnum(enum.Enum):
    high = "high"
    medium = "medium"
    low = "low"


class User(Base):
    __tablename__ = 'users'

    user_id = Column(BIGINT, primary_key=True, autoincrement=True)
    email = Column(String, nullable=False, unique=True)
    password = Column(String, nullable=False)
    full_name = Column(String)
    avatar_url = Column(String)
    job_title = Column(String)
    phone = Column(String)
    location = Column(String)
    bio = Column(Text)
    join_date = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    created_projects = relationship("Project", back_populates="creator")
    project_memberships = relationship("ProjectMember", back_populates="user")
    assigned_tasks = relationship("Task", foreign_keys="Task.assignee_id", back_populates="assignee")
    assigned_by_tasks = relationship("Task", foreign_keys="Task.assigned_by", back_populates="assigner")
    uploaded_attachments = relationship("Attachment", back_populates="uploader")
    sent_invitations = relationship("Invitation", back_populates="inviter")
    notifications = relationship("Notification", back_populates="user")
    messages = relationship("Message", back_populates="user")


class Project(Base):
    __tablename__ = 'projects'

    project_id = Column(BIGINT, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    status = Column(ENUM(ProjectStatusEnum, name="project_status_t"), nullable=False, default=ProjectStatusEnum.active)
    progress_percent = Column(SMALLINT, default=0)
    deadline = Column(DateTime(timezone=True))
    created_by = Column(BIGINT, ForeignKey('users.user_id', ondelete='RESTRICT'), nullable=False)

    # Check constraint
    __table_args__ = (
        CheckConstraint('progress_percent >= 0 AND progress_percent <= 100', name='chk_progress_percent'),
    )

    # Relationships
    creator = relationship("User", back_populates="created_projects")
    project_members = relationship("ProjectMember", back_populates="project")
    tasks = relationship("Task", back_populates="project")
    attachments = relationship("Attachment", back_populates="project")
    invitations = relationship("Invitation", back_populates="project")
    project_messages = relationship("ProjectMessage", back_populates="project")


class ProjectMember(Base):
    __tablename__ = 'projectmember'

    project_id = Column(BIGINT, ForeignKey('projects.project_id', ondelete='CASCADE'), primary_key=True)
    user_id = Column(BIGINT, ForeignKey('users.user_id', ondelete='CASCADE'), primary_key=True)
    role = Column(String, nullable=False)
    initials = Column(String)
    color_theme = Column(String)
    can_edit = Column(Boolean, nullable=False, default=False)
    can_delete = Column(Boolean, nullable=False, default=False)
    can_invite = Column(Boolean, nullable=False, default=False)

    # Relationships
    project = relationship("Project", back_populates="project_members")
    user = relationship("User", back_populates="project_memberships")


class Task(Base):
    __tablename__ = 'tasks'

    task_id = Column(BIGINT, primary_key=True, autoincrement=True)
    project_id = Column(BIGINT, ForeignKey('projects.project_id', ondelete='CASCADE'), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text)
    priority = Column(ENUM(TaskPriorityEnum, name="task_priority_t"), nullable=False, default=TaskPriorityEnum.medium)
    status = Column(ENUM(TaskStatusEnum, name="task_status_t"), nullable=False, default=TaskStatusEnum.pending)
    due_date = Column(DateTime(timezone=True))
    assigned_by = Column(BIGINT, ForeignKey('users.user_id', ondelete='SET NULL'))
    assignee_id = Column(BIGINT, ForeignKey('users.user_id', ondelete='SET NULL'))

    # Relationships
    project = relationship("Project", back_populates="tasks")
    assigner = relationship("User", foreign_keys=[assigned_by], back_populates="assigned_by_tasks")
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_tasks")
    submission = relationship("Submission", back_populates="task", uselist=False)


class Submission(Base):
    __tablename__ = 'submissions'

    submission_id = Column(BIGINT, primary_key=True, autoincrement=True)
    task_id = Column(BIGINT, ForeignKey('tasks.task_id', ondelete='CASCADE'), nullable=False, unique=True)
    submitted_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String)
    comment = Column(Text)
    feedback = Column(Text)

    # Check constraint
    __table_args__ = (
        CheckConstraint('submitted_at <= now()', name='chk_submissions_time'),
    )

    # Relationships
    task = relationship("Task", back_populates="submission")
    attachments = relationship("Attachment", back_populates="submission")


class Attachment(Base):
    __tablename__ = 'attachments'

    attachment_id = Column(BIGINT, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    file_type = Column(String)
    file_size = Column(BIGINT)
    file_url = Column(String, nullable=False)
    uploaded_by = Column(BIGINT, ForeignKey('users.user_id', ondelete='SET NULL'), nullable=False)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    project_id = Column(BIGINT, ForeignKey('projects.project_id', ondelete='CASCADE'))
    submission_id = Column(BIGINT, ForeignKey('submissions.submission_id', ondelete='CASCADE'))

    # XOR constraint
    __table_args__ = (
        CheckConstraint(
            '(project_id IS NOT NULL AND submission_id IS NULL) OR (project_id IS NULL AND submission_id IS NOT NULL)',
            name='chk_attachments_xor'
        ),
    )

    # Relationships
    uploader = relationship("User", back_populates="uploaded_attachments")
    project = relationship("Project", back_populates="attachments")
    submission = relationship("Submission", back_populates="attachments")


class Invitation(Base):
    __tablename__ = 'invitations'

    invitation_id = Column(BIGINT, primary_key=True, autoincrement=True)
    project_id = Column(BIGINT, ForeignKey('projects.project_id', ondelete='CASCADE'), nullable=False)
    invited_by = Column(BIGINT, ForeignKey('users.user_id', ondelete='CASCADE'), nullable=False)
    invited_email = Column(String, nullable=False)
    target_role = Column(String)
    status = Column(String, nullable=False, default='pending')
    invited_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    project = relationship("Project", back_populates="invitations")
    inviter = relationship("User", back_populates="sent_invitations")


class Notification(Base):
    __tablename__ = 'notifications'

    notification_id = Column(BIGINT, primary_key=True, autoincrement=True)
    user_id = Column(BIGINT, ForeignKey('users.user_id', ondelete='CASCADE'), nullable=False)
    type = Column(String)
    title = Column(String)
    message = Column(Text)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="notifications")


class ProjectMessage(Base):
    __tablename__ = 'projectmessage'

    project_message_id = Column(BIGINT, primary_key=True, autoincrement=True)
    project_id = Column(BIGINT, ForeignKey('projects.project_id', ondelete='CASCADE'), nullable=False)

    # Relationships
    project = relationship("Project", back_populates="project_messages")
    messages = relationship("Message", back_populates="project_message")


class Message(Base):
    __tablename__ = 'message'

    message_id = Column(BIGINT, primary_key=True, autoincrement=True)
    project_message_id = Column(BIGINT, ForeignKey('projectmessage.project_message_id', ondelete='CASCADE'),
                                nullable=False)
    user_id = Column(BIGINT, ForeignKey('users.user_id', ondelete='SET NULL'), nullable=False)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, nullable=False, default=False)
    sent_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    project_message = relationship("ProjectMessage", back_populates="messages")
    user = relationship("User", back_populates="messages")


# Create indexes (optional but recommended for performance)
indexes = [
    Index('idx_tasks_project', Task.project_id),
    Index('idx_submissions_task', Submission.task_id),
    Index('idx_attachments_project', Attachment.project_id),
    Index('idx_attachments_submission', Attachment.submission_id),
    Index('idx_invitations_project', Invitation.project_id),
]