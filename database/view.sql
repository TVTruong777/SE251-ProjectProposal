-- Active: 1765211639001@@127.0.0.1@3306@TaskFlow
-- ====================================================================
-- Views - Useful views for querying
-- ====================================================================
USE TaskFlow;

-- View: Project overview statistics
CREATE VIEW project_overview AS
SELECT
    p.project_id,
    p.name AS project_name,
    p.status,
    p.progress_percent,
    p.deadline,
    u.full_name AS created_by_name,
    COUNT(DISTINCT pm.user_id) AS total_members,
    COUNT(DISTINCT t.task_id) AS total_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.task_id END) AS completed_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'in_progress' THEN t.task_id END) AS inprogress_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'pending' THEN t.task_id END) AS pending_tasks
FROM Project p
LEFT JOIN User u ON p.created_by = u.user_id
LEFT JOIN ProjectMembers pm ON p.project_id = pm.project_id
LEFT JOIN Task t ON p.project_id = t.project_id
GROUP BY p.project_id, p.name, p.status, p.progress_percent, p.deadline, u.full_name;

-- View: Task list with detailed information
CREATE VIEW task_details AS
SELECT
    t.task_id,
    t.title,
    t.description,
    t.priority,
    t.status,
    t.due_date,
    p.name AS project_name,
    u1.full_name AS assigned_by_name,
    u2.full_name AS assignee_name,
    u2.email AS assignee_email,
    s.status AS submission_status,
    s.submitted_at,
    CASE
        WHEN t.due_date < NOW() AND t.status != 'completed' THEN 'Overdue'
        WHEN DATEDIFF(t.due_date, NOW()) <= 3 AND t.status != 'completed' THEN 'Due Soon'
        ELSE 'Normal'
    END AS urgency_status
FROM Task t
JOIN Project p ON t.project_id = p.project_id
LEFT JOIN User u1 ON t.assigned_by = u1.user_id
LEFT JOIN User u2 ON t.assignee_id = u2.user_id
LEFT JOIN Submission s ON t.task_id = s.task_id;

-- View: Member statistics in projects
CREATE VIEW member_statistics AS
SELECT
    u.user_id,
    u.full_name,
    u.email,
    COUNT(DISTINCT pm.project_id) AS total_projects,
    COUNT(DISTINCT t.task_id) AS total_tasks_assigned,
    COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.task_id END) AS completed_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'in_progress' THEN t.task_id END) AS inprogress_tasks,
    COUNT(DISTINCT CASE WHEN t.due_date < NOW() AND t.status != 'completed' THEN t.task_id END) AS overdue_tasks
FROM User u
LEFT JOIN ProjectMembers pm ON u.user_id = pm.user_id
LEFT JOIN Task t ON u.user_id = t.assignee_id
GROUP BY u.user_id, u.full_name, u.email;