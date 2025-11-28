CREATE DATABASE database_webapp;

-- 1. Create enum types
CREATE TYPE project_status_t AS ENUM ('active','on-hold','completed');
CREATE TYPE task_status_t    AS ENUM ('pending','in-progress','completed');
CREATE TYPE task_priority_t  AS ENUM ('high','medium','low');

-- 2. Users
CREATE TABLE Users (
  user_id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  password   TEXT NOT NULL,
  full_name  TEXT,
  avatar_url TEXT,
  job_title  TEXT,
  phone      TEXT,
  location   TEXT,
  bio        TEXT,
  join_date  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Projects
CREATE TABLE Projects (
  project_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name             TEXT NOT NULL,
  description      TEXT,
  status           project_status_t NOT NULL DEFAULT 'active',
  progress_percent SMALLINT CHECK (progress_percent >= 0 AND progress_percent <= 100) DEFAULT 0,
  deadline         TIMESTAMPTZ,
  created_by       BIGINT NOT NULL,
  CONSTRAINT fk_projects_created_by FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE RESTRICT
);

-- 4. Project Members (junction)
CREATE TABLE ProjectMember (
  project_id  BIGINT NOT NULL,
  user_id     BIGINT NOT NULL,
  role        TEXT NOT NULL,
  initials    TEXT,
  color_theme TEXT,
  can_edit    BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete  BOOLEAN NOT NULL DEFAULT FALSE,
  can_invite  BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (project_id, user_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_user    FOREIGN KEY (user_id)    REFERENCES users(user_id)    ON DELETE CASCADE
);

-- 5. Tasks
CREATE TABLE Tasks (
  task_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id  BIGINT NOT NULL,
  title       TEXT NOT NULL,
  description TEXT,
  priority    task_priority_t NOT NULL DEFAULT 'medium',
  status      task_status_t NOT NULL DEFAULT 'pending',
  due_date    TIMESTAMPTZ,
  assigned_by BIGINT,        -- assigner (may be NULL for system tasks)
  assignee_id BIGINT,        -- assignee (may be NULL)
  CONSTRAINT fk_tasks_project    FOREIGN KEY (project_id)  REFERENCES projects(project_id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_assignedby FOREIGN KEY (assigned_by) REFERENCES users(user_id)     ON DELETE SET NULL,
  CONSTRAINT fk_tasks_assignee   FOREIGN KEY (assignee_id) REFERENCES users(user_id)     ON DELETE SET NULL
);

-- 6. Submissions
-- Semantic constraint 6 interpreted as: "one submission per task" -> enforce UNIQUE(task_id)
CREATE TABLE Submissions (
  submission_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id       BIGINT NOT NULL UNIQUE,
  submitted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  status        TEXT,
  comment       TEXT,
  feedback      TEXT,
  CONSTRAINT fk_submissions_task FOREIGN KEY (task_id) REFERENCES tasks(task_id) ON DELETE CASCADE,
  CONSTRAINT chk_submissions_time CHECK (submitted_at <= now())
);

-- 7. Attachments
CREATE TABLE Attachments (
  attachment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  file_type     TEXT,
  file_size     BIGINT,
  file_url      TEXT NOT NULL,
  uploaded_by   BIGINT NOT NULL,
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  project_id    BIGINT,       -- either project_id OR submission_id must be NOT NULL (exclusive)
  submission_id BIGINT,
  CONSTRAINT fk_attachments_uploader FOREIGN KEY (uploaded_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_attachments_project  FOREIGN KEY (project_id)    REFERENCES projects(project_id) ON DELETE CASCADE,
  CONSTRAINT fk_attachments_submission FOREIGN KEY (submission_id) REFERENCES submissions(submission_id) ON DELETE CASCADE,
  -- XOR constraint: exactly one of project_id or submission_id is NOT NULL
  CONSTRAINT chk_attachments_xor CHECK (
    (project_id IS NOT NULL AND submission_id IS NULL)
    OR
    (project_id IS NULL AND submission_id IS NOT NULL)
  )
);

-- 8. Invitations
CREATE TABLE Invitations (
  invitation_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id    BIGINT NOT NULL,
  invited_by    BIGINT NOT NULL,
  invited_email TEXT NOT NULL,
  target_role   TEXT,
  status        TEXT NOT NULL DEFAULT 'pending',
  invited_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_invitations_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE,
  CONSTRAINT fk_invitations_inviter FOREIGN KEY (invited_by)  REFERENCES users(user_id)    ON DELETE CASCADE
);

-- 9. Notifications
CREATE TABLE Notifications (
  notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT NOT NULL,
  type            TEXT,
  title           TEXT,
  message         TEXT,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 10. ProjectMessage and Message
CREATE TABLE ProjectMessage (
  project_message_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id         BIGINT NOT NULL,
  CONSTRAINT fk_pm_projectmsg_project FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE
);

CREATE TABLE Message (
  message_id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_message_id  BIGINT NOT NULL,
  user_id             BIGINT NOT NULL,
  content             TEXT NOT NULL,
  is_read             BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_message_pm FOREIGN KEY (project_message_id) REFERENCES ProjectMessage(project_message_id) ON DELETE CASCADE,
  CONSTRAINT fk_message_user FOREIGN KEY (user_id)            REFERENCES users(user_id)           ON DELETE SET NULL
);

-- 11. Indexes (optional helpful ones)
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_submissions_task ON submissions(task_id);
CREATE INDEX idx_attachments_project ON attachments(project_id);
CREATE INDEX idx_attachments_submission ON attachments(submission_id);
CREATE INDEX idx_invitations_project ON invitations(project_id);



-- 13. (Optional) Additional safety: ensure a project member can only have one role at a time:
--     The PK (project_id,user_id) already ensures at most one row per user per project.
--     If you want to prevent the same role appearing for multiple users that violates "one Role at a time" semantic,
--     that's unusual — we interpret your semantic as "a member (user) can have only one role per project (enforced by PK)."

-- 14. Example: enforce that project.status must be one of enum values already handled by enum type.

-- 15. (Optional) Grants (adjust to your needs)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO your_app_role;

-- End of script
