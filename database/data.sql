-- 1. Users
INSERT INTO Users (email, password, full_name, avatar_url, job_title, phone, location, bio)
VALUES
('alice@example.com', 'pass123', 'Alice Nguyen', NULL, 'Project Manager', '0901111111', 'HCM', 'PM of multiple teams'),
('bob@example.com', 'pass123', 'Bob Tran', NULL, 'Developer', '0902222222', 'HCM', 'Backend developer'),
('charlie@example.com', 'pass123', 'Charlie Le', NULL, 'Developer', '0903333333', 'Hanoi', 'Frontend developer'),
('daisy@example.com', 'pass123', 'Daisy Vo', NULL, 'Designer', '0904444444', 'HCM', 'UI/UX designer'),
('eric@example.com', 'pass123', 'Eric Pham', NULL, 'QA Engineer', '0905555555', 'Danang', 'Software tester'),
('fiona@example.com', 'pass123', 'Fiona Dang', NULL, 'Scrum Master', '0906666666', 'HCM', 'Scrum master of Agile team'),
('george@example.com', 'pass123', 'George Lam', NULL, 'Data Analyst', '0907777777', 'Hanoi', 'Data analytics specialist');

-- 2. Projects
INSERT INTO Projects (name, description, status, progress_percent, deadline, created_by)
VALUES
('Website Redesign', 'Revamp company website', 'active', 20, '2025-12-31', 1),
('Mobile App', 'Build Android/iOS app', 'on-hold', 10, '2025-08-15', 2),
('AI Research', 'Experiment with NLP models', 'active', 5, '2026-01-01', 3),
('Data Migration', 'Move legacy DB to cloud', 'completed', 100, '2025-05-01', 4),
('Marketing Campaign', 'New product launch', 'active', 40, '2025-10-10', 5),
('Security Audit', 'Perform full system audit', 'on-hold', 0, '2026-02-20', 6),
('Game Prototype', 'Develop game concept demo', 'active', 15, '2026-03-15', 7);

-- 3. Project Members
INSERT INTO ProjectMember (project_id, user_id, role, initials, color_theme, can_edit, can_delete, can_invite)
VALUES
(1, 1, 'Manager', 'AN', 'blue', TRUE, TRUE, TRUE),
(1, 2, 'Developer', 'BT', 'green', TRUE, FALSE, FALSE),
(2, 2, 'Manager', 'BT', 'red', TRUE, TRUE, TRUE),
(3, 3, 'Researcher', 'CL', 'purple', TRUE, FALSE, FALSE),
(4, 4, 'Lead Designer', 'DV', 'orange', TRUE, TRUE, FALSE),
(5, 5, 'Leader', 'EP', 'yellow', TRUE, TRUE, TRUE),
(7, 7, 'Developer', 'GL', 'cyan', TRUE, FALSE, FALSE);

-- 4. Tasks
INSERT INTO Tasks (project_id, title, description, priority, status, due_date, assigned_by, assignee_id)
VALUES
(1, 'Setup Hosting', 'Prepare hosting environment', 'high', 'in-progress', '2025-12-01', 1, 2),
(1, 'Create Landing Page', 'Build UI for homepage', 'medium', 'pending', '2025-12-15', 1, 4),
(2, 'Define API Spec', 'Write API docs for mobile app', 'high', 'pending', '2025-08-01', 2, 3),
(3, 'Dataset Collection', 'Collect data for training', 'medium', 'in-progress', '2026-01-05', 3, 7),
(4, 'Backup Old System', 'Store legacy data', 'low', 'completed', '2025-04-10', 4, 5),
(5, 'Create Posters', 'Design campaign posters', 'medium', 'pending', '2025-10-01', 5, 4),
(7, 'Build Prototype UI', 'Create UI mockup', 'high', 'in-progress', '2026-03-01', 7, 4);

-- 5. Submissions
INSERT INTO Submissions (task_id, submitted_at, status, comment, feedback)
VALUES
(1, '2025-11-01', 'reviewing', 'Initial deployment ready', 'Looks good'),
(2, '2025-11-05', 'pending', 'Homepage draft ready', NULL),
(3, '2025-07-20', 'reviewing', 'API draft completed', 'Needs revision'),
(4, '2025-11-20', 'approved', 'Dataset collected', 'Good job'), -- FIXED
(5, '2025-04-02', 'approved', 'Backup done', 'OK'),
(6, '2025-09-20', 'reviewing', 'Poster samples uploaded', NULL),
(7, '2025-11-25', 'reviewing', 'UI prototype ready', NULL); -- FIXED

-- 6. Attachments
INSERT INTO Attachments (name, file_type, file_size, file_url, uploaded_by, project_id, submission_id)
VALUES
('requirements.pdf', 'pdf', 200000, '/files/req.pdf', 1, 1, NULL),
('design.png', 'png', 500000, '/files/design.png', 4, NULL, 2),
('api_doc.docx', 'docx', 300000, '/files/api.docx', 2, NULL, 3),
('dataset.zip', 'zip', 2000000, '/files/dataset.zip', 3, NULL, 4),
('backup.log', 'txt', 10000, '/files/backup.log', 4, NULL, 5),
('poster.psd', 'psd', 1500000, '/files/poster.psd', 5, NULL, 6),
('prototype_ui.fig', 'fig', 900000, '/files/ui.fig', 7, NULL, 7);

-- 7. Invitations
INSERT INTO Invitations (project_id, invited_by, invited_email, target_role, status)
VALUES
(1, 1, 'newdev1@example.com', 'Developer', 'pending'),
(1, 1, 'newdev2@example.com', 'Tester', 'accepted'),
(2, 2, 'designer@example.com', 'Designer', 'pending'),
(2, 2, 'advisor@example.com', 'Advisor', 'pending'),
(5, 5, 'marketing1@example.com', 'Marketer', 'accepted'),
(5, 5, 'marketing2@example.com', 'Marketer', 'pending'),
(1, 1, 'intern@example.com', 'Intern', 'pending');

-- 8. Notifications
INSERT INTO Notifications (user_id, type, title, message, is_read)
VALUES
(1, 'system', 'Welcome', 'Thanks for joining the platform!', FALSE),
(2, 'task', 'Task Assigned', 'You have been assigned a new task.', FALSE),
(3, 'invite', 'Project Invitation', 'You were invited to a project', TRUE),
(4, 'upload', 'File Uploaded', 'Your design file has been uploaded', FALSE),
(5, 'task', 'Task Completed', 'Backup operation completed', TRUE),
(6, 'system', 'Reminder', 'Daily scrum meeting at 9 AM', FALSE),
(7, 'message', 'New Message', 'You have unread messages.', FALSE);

-- 9. ProjectMessage
INSERT INTO ProjectMessage (project_id)
VALUES
(1),(2),(3),(4),(5),(6),(7);

-- 10. Message
INSERT INTO Message (project_message_id, user_id, content)
VALUES
(1, 1, 'Hello team, welcome to project 1!'),
(2, 2, 'Update the API docs soon.'),
(3, 3, 'Dataset preparation going well.'),
(4, 4, 'System backup completed.'),
(5, 5, 'Posters are being created.'),
(6, 6, 'Security audit paused.'),
(7, 7, 'Prototype UI ready for review.');
