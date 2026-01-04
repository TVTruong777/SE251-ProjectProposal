-- Active: 1765211639001@@127.0.0.1@3306@TaskFlow
-- ====================================================================
-- Triggers - Automatic updates and constraint checks
-- ====================================================================
USE TaskFlow;

-- Trigger: Validate attachment belongs to either project OR submission (not both or neither)
DELIMITER $$

CREATE TRIGGER check_attachment_reference_before_insert
BEFORE INSERT ON Attachment
FOR EACH ROW
BEGIN
    IF (NEW.project_id IS NULL AND NEW.submission_id IS NULL) OR
       (NEW.project_id IS NOT NULL AND NEW.submission_id IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Attachment must belong to either a project or a submission, not both or neither';
    END IF;
END$$

CREATE TRIGGER check_attachment_reference_before_update
BEFORE UPDATE ON Attachment
FOR EACH ROW
BEGIN
    IF (NEW.project_id IS NULL AND NEW.submission_id IS NULL) OR
       (NEW.project_id IS NOT NULL AND NEW.submission_id IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Attachment must belong to either a project or a submission, not both or neither';
    END IF;
END$$


-- Trigger: Automatically update project progress_percent based on tasks
CREATE TRIGGER update_project_progress_after_task_update
AFTER UPDATE ON Task
FOR EACH ROW
BEGIN
    DECLARE total_tasks INT;
    DECLARE completed_tasks INT;
    DECLARE new_progress DECIMAL(5,2);

    IF OLD.status != NEW.status THEN
        SELECT COUNT(*) INTO total_tasks
        FROM Task
        WHERE project_id = NEW.project_id;

        SELECT COUNT(*) INTO completed_tasks
        FROM Task
        WHERE project_id = NEW.project_id
          AND status = 'completed';

        IF total_tasks > 0 THEN
            SET new_progress = (completed_tasks / total_tasks) * 100;

            UPDATE Project
            SET progress_percent = new_progress
            WHERE project_id = NEW.project_id;
        END IF;
    END IF;
END$$

-- Trigger: Create notification when a new task is assigned
CREATE TRIGGER create_notification_on_task_assignment
AFTER INSERT ON Task
FOR EACH ROW
BEGIN
    IF NEW.assignee_id IS NOT NULL THEN
        INSERT INTO Notification (user_id, type, title, message, related_project_id, related_task_id)
        VALUES (
            NEW.assignee_id,
            'new_task',
            'New Task Assigned',
            CONCAT('You have been assigned a new task: ', NEW.title),
            NEW.project_id,
            NEW.task_id
        );
    END IF;
END$$

-- Trigger: Create notification when a new submission is made
CREATE TRIGGER create_notification_on_submission
AFTER INSERT ON Submission
FOR EACH ROW
BEGIN
    DECLARE assigner_id INT;
    DECLARE task_title VARCHAR(255);

    SELECT assigned_by, title INTO assigner_id, task_title
    FROM Task
    WHERE task_id = NEW.task_id;

    IF assigner_id IS NOT NULL THEN
        INSERT INTO Notification (user_id, type, title, message, related_task_id)
        VALUES (
            assigner_id,
            'submission',
            'New Submission',
            CONCAT('Task "', task_title, '" has been submitted'),
            NEW.task_id
        );
    END IF;
END$$

DELIMITER ;

DELIMITER $$

-- Trigger: Check can_invite permission before creating invitation
CREATE TRIGGER check_invite_permission_before_insert
BEFORE INSERT ON Invitation
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM ProjectMembers
        WHERE project_id = NEW.project_id
          AND user_id = NEW.invited_by
          AND can_invite = TRUE -- Ensures we only check members with permission
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'User does not have permission to invite members to this project';
    END IF;
END$$

DELIMITER ;

DELIMITER //