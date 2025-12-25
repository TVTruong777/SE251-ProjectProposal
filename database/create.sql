-- Active: 1765211639001@@127.0.0.1@3306@TaskFlow
-- Active: 1765211639001@@127.0.0.1@3306@TaskFlow
-- ====================================================================
-- TaskFlow Database Schema
-- ====================================================================

-- Create database
DROP DATABASE IF EXISTS TaskFlow;
CREATE DATABASE TaskFlow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE TaskFlow;

-- ====================================================================
-- 1. users Table - Manages user account information
-- ====================================================================
CREATE TABLE User (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    job_title VARCHAR(100),
    phone VARCHAR(20),
    location VARCHAR(255),
    bio TEXT,
    join_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_email (email),
    INDEX idx_full_name (full_name)
) ENGINE=InnoDB;

-- ====================================================================
-- 2. projects Table - Manages project information
-- ====================================================================
CREATE TABLE Project (
    project_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('active', 'on_hold', 'completed') NOT NULL DEFAULT 'active',
    progress_percent DECIMAL(5,2) DEFAULT 0.00 CHECK (progress_percent >= 0 AND progress_percent <= 100),
    deadline DATE,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (created_by) REFERENCES User(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_status (status),
    INDEX idx_created_by (created_by),
    INDEX idx_deadline (deadline)
) ENGINE=InnoDB;

-- ====================================================================
-- 3. project_members Table - Manages project members
-- ====================================================================
CREATE TABLE ProjectMembers (
    project_id INT NOT NULL,
    user_id INT NOT NULL,
    role ENUM('admin', 'editor', 'viewer') NOT NULL DEFAULT 'viewer',
    initials VARCHAR(5),
    color_theme VARCHAR(7) DEFAULT '#3B82F6',
    can_edit BOOLEAN DEFAULT FALSE,
    can_delete BOOLEAN DEFAULT FALSE,
    can_invite BOOLEAN DEFAULT FALSE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES Project(project_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (user_id) REFERENCES User(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_role (role),
    INDEX idx_user (user_id)
) ENGINE=InnoDB;

-- ====================================================================
-- 4. tasks Table - Manages tasks and work items
-- ====================================================================
CREATE TABLE Task (
    task_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    priority ENUM('high', 'medium', 'low') NOT NULL DEFAULT 'medium',
    status ENUM('pending', 'in_progress', 'completed') NOT NULL DEFAULT 'pending',
    due_date DATETIME,
    assigned_by INT,
    assignee_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (project_id) REFERENCES Project(project_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES User(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (assignee_id) REFERENCES User(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_project (project_id),
    INDEX idx_status (status),
    INDEX idx_priority (priority),
    INDEX idx_assignee (assignee_id),
    INDEX idx_due_date (due_date)
) ENGINE=InnoDB;

-- ====================================================================
-- 5. submissions Table - Manages task submissions and work results
-- ====================================================================
CREATE TABLE Submission (
    submission_id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT NOT NULL UNIQUE,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('submitted', 'approved', 'rejected', 'revision-requested') NOT NULL DEFAULT 'submitted',
    comment TEXT,
    feedback TEXT,
    reviewed_at TIMESTAMP NULL,

    FOREIGN KEY (task_id) REFERENCES Task(task_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_task (task_id),
    INDEX idx_status (status),
    INDEX idx_submitted_at (submitted_at)
) ENGINE=InnoDB;

-- ====================================================================
-- 6. attachments Table - Manages file attachments
-- ====================================================================
CREATE TABLE Attachment (
    attachment_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50),
    file_size BIGINT COMMENT 'File size in bytes',
    file_url VARCHAR(500) NOT NULL,
    uploaded_by INT NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    project_id INT NULL,
    submission_id INT NULL,

    FOREIGN KEY (uploaded_by) REFERENCES User(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (project_id) REFERENCES Project(project_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (submission_id) REFERENCES Submission(submission_id) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_project (project_id),
    INDEX idx_submission (submission_id),
    INDEX idx_uploaded_by (uploaded_by),
    INDEX idx_uploaded_at (uploaded_at)
) ENGINE=InnoDB;

-- ====================================================================
-- 7. invitations Table - Manages project invitations
-- ====================================================================
CREATE TABLE Invitation (
    invitation_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    invited_by INT NOT NULL,
    invited_email VARCHAR(255) NOT NULL,
    target_role ENUM('admin', 'editor', 'viewer') NOT NULL DEFAULT 'viewer',
    status ENUM('pending', 'accepted', 'declined') NOT NULL DEFAULT 'pending',
    invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP NULL,
    invitation_token VARCHAR(255) UNIQUE,

    FOREIGN KEY (project_id) REFERENCES Project(project_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (invited_by) REFERENCES User(user_id) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_project (project_id),
    INDEX idx_status (status),
    INDEX idx_email (invited_email),
    INDEX idx_token (invitation_token)
) ENGINE=InnoDB;

-- ====================================================================
-- 8. notifications Table - Manages system notifications
-- ====================================================================
CREATE TABLE Notification (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type ENUM('new_task', 'deadline', 'invitation', 'submission', 'comment', 'mention', 'update', 'other') NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP NULL,
    related_project_id INT NULL,
    related_task_id INT NULL,

    FOREIGN KEY (user_id) REFERENCES User(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (related_project_id) REFERENCES Project(project_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (related_task_id) REFERENCES Task(task_id) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_user (user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_type (type),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- ====================================================================
-- 9. message Table
-- ====================================================================
CREATE TABLE Message (
  message_id          INT AUTO_INCREMENT PRIMARY KEY,
  project_id  INT NOT NULL,
  user_id             INT NOT NULL,
  content             TEXT NOT NULL,
  is_read             BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_message_pm FOREIGN KEY (project_id)
    REFERENCES Project(project_id) ON DELETE CASCADE,
  CONSTRAINT fk_message_user FOREIGN KEY (user_id)
    REFERENCES User(user_id) ON DELETE CASCADE
);

-- ====================================================================
-- End of script
-- ====================================================================