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
('viewer@taskflow.com', 'Hoàng Văn Em', 'Tester', '0905678901', 'TP.HCM', 'Software tester', 'viewer123'),
('devops@taskflow.com', 'Hoàng Đình Đức', 'DevOps Engineer', '0906789012', 'Hà Nội', 'Cloud and CI/CD expert', 'devops123'), -- ID 6
('marketing@taskflow.com', 'Nguyễn Thị Hương', 'Marketing Specialist', '0907890123', 'Đà Nẵng', 'Digital marketing and content', 'marketing123'); -- ID 7

-- Insert sample projects
INSERT INTO Project (name, description, status, progress_percent, deadline, created_by) VALUES
('Company Website', 'Build new company introduction website', 'active', 45.00, '2025-03-15', 1),
('Mobile Application', 'Develop mobile app for iOS and Android', 'active', 20.00, '2025-06-30', 1),
('CRM System', 'Deploy customer relationship management system', 'on_hold', 60.00, '2025-04-20', 2),
('Internal Tooling', 'Develop internal automation and reporting tools.', 'active', 80.00, '2025-01-31', 6), -- ID 4
('Marketing Campaign Q1', 'Plan and execute Q1 marketing strategy.', 'active', 10.00, '2025-03-01', 7); -- ID 5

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
(3, 3, 'editor', TRUE, FALSE, FALSE),
(4, 6, 'admin', TRUE, TRUE, TRUE), -- Đức (Admin)
(4, 3, 'editor', TRUE, FALSE, FALSE), -- Cường (Editor)
(4, 2, 'viewer', FALSE, FALSE, FALSE),
(5, 7, 'admin', TRUE, TRUE, TRUE), -- Hương (Admin)
(5, 4, 'editor', TRUE, FALSE, FALSE), -- Dung (Editor)
(5, 1, 'viewer', FALSE, FALSE, FALSE),
(3, 4, 'viewer', FALSE, FALSE, FALSE),
(3, 5, 'viewer', FALSE, FALSE, FALSE),
(4, 4, 'editor', TRUE, FALSE, FALSE),
(5, 5, 'editor', TRUE, FALSE, FALSE);

-- Insert sample tasks
INSERT INTO Task (project_id, title, description, priority, status, due_date, assigned_by, assignee_id) VALUES
(1, 'Design homepage interface', 'Create mockup and prototype for homepage', 'high', 'completed', '2025-01-15 17:00:00', 1, 4),
(1, 'Develop backend API', 'Build RESTful API for the system', 'high', 'in_progress', '2025-01-20 17:00:00', 1, 3),
(1, 'Write unit tests', 'Write test cases for modules', 'medium', 'pending', '2025-01-25 17:00:00', 2, 3),
(2, 'Research technology', 'Evaluate React Native vs Flutter', 'high', 'completed', '2024-12-20 17:00:00', 1, 2),
(2, 'Design database', 'Design database for application', 'high', 'in_progress', '2025-01-10 17:00:00', 1, 3),
(3, 'Analyze requirements', 'Gather and analyze customer requirements', 'medium', 'completed', '2024-12-15 17:00:00', 2, 2),
(1, 'Review final design mockups', 'Review and approve all design mockups before implementation', 'high', 'pending', '2025-01-06 10:00:00', 1, 3), -- ID 7
(1, 'Optimize image loading', 'Compress and lazy-load all static images', 'medium', 'pending', '2025-01-28 17:00:00', 2, 3), -- ID 8
(2, 'Implement push notifications', 'Integrate push notification service (Firebase/OneSignal)', 'high', 'in_progress', '2025-01-10 17:00:00', 1, 3), -- ID 9
(2, 'Fix user login bug', 'Resolve issue where users cannot log in with correct credentials', 'high', 'completed', '2024-12-28 17:00:00', 1, 2), -- ID 10
(3, 'Finalize data migration script', 'Write and test the final script to migrate legacy data to the new system', 'high', 'pending', '2024-12-25 17:00:00', 2, 3), -- ID 11 (OVERDUE)
(4, 'Set up CI/CD pipeline', 'Configure Github Actions/Gitlab CI for automated testing and deployment', 'high', 'in_progress', '2025-01-20 17:00:00', 6, 3), -- ID 12
(4, 'Document deployment process', 'Write detailed documentation for manual deployment steps', 'low', 'pending', '2025-02-15 17:00:00', 6, 3), -- ID 13
(5, 'Create social media content plan', 'Develop a 3-month content calendar for all social channels', 'medium', 'pending', '2025-02-01 17:00:00', 7, 4), -- ID 14
(5, 'Launch email drip campaign', 'Set up and initiate the new customer onboarding email sequence', 'low', 'completed', '2025-01-01 17:00:00', 7, 4),
('2', 'Conduct final UAT', 'Perform comprehensive User Acceptance Testing before launch.', 'high', 'pending', '2025-02-10 17:00:00', 1, 5), -- ID 16
-- Task for User 4 (Dung) in Project 4 (Internal Tooling)
('4', 'Create UI mockups for Dashboard', 'Design the main dashboard interface for the internal tool.', 'medium', 'in_progress', '2025-01-25 17:00:00', 6, 4); -- ID 17

-- Insert sample submissions
INSERT INTO Submission (task_id, status, comment, feedback) VALUES
(1, 'approved', 'Completed mockup according to requirements', 'Beautiful design, meets requirements'),
(4, 'approved', 'Propose using React Native', 'Reasonable choice, approved'),
(10, 'approved', 'Login bug fixed and thoroughly tested.', 'Looks good, merge request approved.'), -- ID 3 (For Task 10)
(15, 'submitted', 'Campaign initiated. Awaiting approval for final launch.', NULL), -- ID 4 (For Task 15)
(7, 'rejected', 'The design uses the wrong color palette.', 'Please review brand guidelines and correct the primary colors.'),
(16, 'submitted', 'UAT complete. Found minor bug in filtering.', NULL);

-- Insert sample attachments
INSERT INTO Attachment (name, file_type, file_size, file_url, uploaded_by, project_id, submission_id) VALUES
('Project Requirements.pdf', 'application/pdf', 2048576, '/files/project1/requirements.pdf', 1, 1, NULL),
('Homepage Mockup.fig', 'application/figma', 5242880, '/files/submissions/mockup-homepage.fig', 4, NULL, 1),
('Analysis Report.docx', 'application/docx', 1048576, '/files/submissions/analysis-report.docx', 2, NULL, 2),
('Migration Plan.pdf', 'application/pdf', 1500000, '/files/project3/migration-plan.pdf', 2, 3, NULL), -- Attachment for Project 3
('Fixed Login Code.zip', 'application/zip', 300000, '/files/submissions/fixed-login.zip', 2, NULL, 3), -- Attachment for Submission 3 (Task 10)
('Email Drip Campaign Strategy.docx', 'application/docx', 800000, '/files/submissions/email-drip-strategy.docx', 4, NULL, 4), -- Attachment for Submission 4 (Task 15)
('Revised Mockup V2.fig', 'application/figma', 6000000, '/files/submissions/revised-mockup-v2.fig', 3, NULL, 5); -- Attachment for Submission 5 (Task 7)

-- Insert sample invitations
INSERT INTO Invitation (project_id, invited_by, invited_email, target_role, status, invitation_token) VALUES
(1, 1, 'newuser@example.com', 'editor', 'pending', MD5(CONCAT('1', 'newuser@example.com', NOW()))),
(2, 1, 'developer@example.com', 'editor', 'pending', MD5(CONCAT('2', 'developer@example.com', NOW()))),
(4, 6, 'testdev@example.com', 'editor', 'pending', MD5(CONCAT('4', 'testdev@example.com', NOW()))),
(5, 7, 'sales@example.com', 'viewer', 'pending', MD5(CONCAT('5', 'sales@example.com', NOW())));

-- Insert sample notifications
INSERT INTO Notification (user_id, type, title, message, related_project_id, related_task_id) VALUES
(3, 'new_task', 'New Task Assigned', 'You have been assigned a new task: Develop backend API', 1, 2),
(3, 'deadline', 'Due Soon', 'Task "Develop backend API" is due in 3 days', 1, 2),
(4, 'new_task', 'New Task Assigned', 'You have been assigned a new task: Design homepage interface', 1, 1),
(1, 'submission', 'New Submission', 'Task "Design homepage interface" has been submitted', NULL, 1),
(3, 'update', 'Submission Approved', 'Your submission for "Fix user login bug" has been approved.', 2, 10), -- User 3's task completed
(4, 'new_task', 'Revision Required', 'Task "Review final design mockups" requires revision.', 1, 7), -- User 4's task needs rework
(3, 'new_task', 'New Task Assigned', 'You have been assigned a new task: Set up CI/CD pipeline', 4, 12),
(7, 'submission', 'New Submission', 'Task "Launch email drip campaign" has been submitted.', 5, 15),
(5, 'new_task', 'New Task Assigned', 'You have been assigned a new task: Conduct final UAT', 2, 16),
(5, 'update', 'New Submission', 'Your submission for UAT is pending review.', 2, 16),
(4, 'deadline', 'Due Soon', 'Task "Create UI mockups for Dashboard" is due next week.', 4, 17);

-- Insert multiple messages with different read statuses
INSERT INTO Message (project_id, user_id, content, is_read, sent_at) VALUES
(1, 1, 'Bug reported in the login module. Priority: High', TRUE, '2025-11-27 13:30:00'),
(1, 2, 'Assigning to the development team.', TRUE, '2025-11-27 13:35:00'),
(2, 3, 'Database maintenance completed successfully.', TRUE, '2025-11-26 22:00:00'),
(3, 4, 'New requirements document uploaded to the drive.', FALSE, '2025-11-25 15:45:00'),
(2, 5, 'Performance test results: All metrics within acceptable range.', TRUE, '2025-11-24 11:20:00'),
(4, 6, 'The CI/CD pipeline setup is complex, need an extra day.', FALSE, '2025-01-05 09:00:00'), -- P4 unread by others
(4, 3, 'Acknowledged. Will adjust the deadline.', TRUE, '2025-01-05 09:15:00'),
(5, 7, 'Q1 campaign creative assets are ready for review.', FALSE, '2025-01-04 14:00:00'), -- P5 unread
(1, 4, 'Design change approved by the client.', TRUE, '2025-11-27 14:00:00'),
(3, 4, 'I had uploaded the new requirements document to the drive.', FALSE, '2025-11-25 15:45:00'), -- Existing message updated to FALSE status
(2, 5, 'Performance test results: All metrics within acceptable range.', TRUE, '2025-11-24 11:20:00'), -- Existing message
(2, 5, 'Checking in: Is the push notification implementation complete?', FALSE, '2025-01-05 10:00:00'),
(4, 4, 'The dashboard mockups will be uploaded by end of day.', TRUE, '2025-01-04 16:30:00');