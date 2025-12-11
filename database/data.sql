-- ====================================================================
-- Sample Data - For testing the system
-- ====================================================================
USE TaskFlow;

-- Insert sample users
INSERT INTO User (email, full_name, job_title, phone, location, bio, password) VALUES
('admin@taskflow.com', 'Nguyễn Văn An', 'Project Manager', '0901234567', 'TP.HCM', 'Project manager with 10 years of experience', 'admin123'),
('editor@taskflow.com', 'Trần Thị Bình', 'Senior Developer', '0902345678', 'TP.HCM', 'Full-stack developer', 'editor123'),
('user1@taskflow.com', 'Lê Văn Cường', 'Developer', '0903456789', 'TP.HCM', 'Backend developer', 'user1123'),
('user2@taskflow.com', 'Phạm Thị Dung', 'Designer', '0904567890', 'TP.HCM', 'UI/UX designer', 'user2123'),
('viewer@taskflow.com', 'Hoàng Văn Em', 'Tester', '0905678901', 'TP.HCM', 'Software tester', 'viewer123');

-- Insert sample projects
INSERT INTO Project (name, description, status, progress_percent, deadline, created_by) VALUES
('Company Website', 'Build new company introduction website', 'active', 45.00, '2025-03-15', 1),
('Mobile Application', 'Develop mobile app for iOS and Android', 'active', 20.00, '2025-06-30', 1),
('CRM System', 'Deploy customer relationship management system', 'on_hold', 60.00, '2025-04-20', 2);

-- Insert project members
INSERT INTO ProjectMembers (project_id, user_id, role, can_edit, can_delete, can_invite) VALUES
(1, 1, 'admin', TRUE, TRUE, TRUE),
(1, 2, 'editor', TRUE, FALSE, TRUE),
(1, 3, 'editor', TRUE, FALSE, FALSE),
(1, 4, 'viewer', FALSE, FALSE, FALSE),
(2, 1, 'admin', TRUE, TRUE, TRUE),
(2, 2, 'editor', TRUE, FALSE, FALSE),
(2, 5, 'viewer', FALSE, FALSE, FALSE),
(3, 2, 'admin', TRUE, TRUE, TRUE),
(3, 3, 'editor', TRUE, FALSE, FALSE);

-- Insert sample tasks
INSERT INTO Task (project_id, title, description, priority, status, due_date, assigned_by, assignee_id) VALUES
(1, 'Design homepage interface', 'Create mockup and prototype for homepage', 'high', 'completed', '2025-01-15 17:00:00', 1, 4),
(1, 'Develop backend API', 'Build RESTful API for the system', 'high', 'in_progress', '2025-01-20 17:00:00', 1, 3),
(1, 'Write unit tests', 'Write test cases for modules', 'medium', 'pending', '2025-01-25 17:00:00', 2, 3),
(2, 'Research technology', 'Evaluate React Native vs Flutter', 'high', 'completed', '2024-12-20 17:00:00', 1, 2),
(2, 'Design database', 'Design database for application', 'high', 'in_progress', '2025-01-10 17:00:00', 1, 3),
(3, 'Analyze requirements', 'Gather and analyze customer requirements', 'medium', 'completed', '2024-12-15 17:00:00', 2, 2);

-- Insert sample submissions
INSERT INTO Submission (task_id, status, comment, feedback) VALUES
(1, 'approved', 'Completed mockup according to requirements', 'Beautiful design, meets requirements'),
(4, 'approved', 'Propose using React Native', 'Reasonable choice, approved');

-- Insert sample attachments
INSERT INTO Attachment (name, file_type, file_size, file_url, uploaded_by, project_id, submission_id) VALUES
('Project Requirements.pdf', 'application/pdf', 2048576, '/files/project1/requirements.pdf', 1, 1, NULL),
('Homepage Mockup.fig', 'application/figma', 5242880, '/files/submissions/mockup-homepage.fig', 4, NULL, 1),
('Analysis Report.docx', 'application/docx', 1048576, '/files/submissions/analysis-report.docx', 2, NULL, 2);

-- Insert sample invitations
INSERT INTO Invitation (project_id, invited_by, invited_email, target_role, status, invitation_token) VALUES
(1, 1, 'newuser@example.com', 'editor', 'pending', MD5(CONCAT('1', 'newuser@example.com', NOW()))),
(2, 1, 'developer@example.com', 'editor', 'pending', MD5(CONCAT('2', 'developer@example.com', NOW())));

-- Insert sample notifications
INSERT INTO Notification (user_id, type, title, message, related_project_id, related_task_id) VALUES
(3, 'new_task', 'New Task Assigned', 'You have been assigned a new task: Develop backend API', 1, 2),
(3, 'deadline', 'Due Soon', 'Task "Develop backend API" is due in 3 days', 1, 2),
(4, 'new_task', 'New Task Assigned', 'You have been assigned a new task: Design homepage interface', 1, 1),
(1, 'submission', 'New Submission', 'Task "Design homepage interface" has been submitted', NULL, 1);

-- Insert multiple messages with different read statuses
INSERT INTO Message (project_id, user_id, content, is_read, sent_at) VALUES
(1, 1, 'Bug reported in the login module. Priority: High', TRUE, '2025-11-27 13:30:00'),
(1, 2, 'Assigning to the development team.', TRUE, '2025-11-27 13:35:00'),
(2, 3, 'Database maintenance completed successfully.', TRUE, '2025-11-26 22:00:00'),
(3, 4, 'New requirements document uploaded to the drive.', FALSE, '2025-11-25 15:45:00'),
(2, 5, 'Performance test results: All metrics within acceptable range.', TRUE, '2025-11-24 11:20:00');