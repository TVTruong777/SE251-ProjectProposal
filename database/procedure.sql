-- ====================================================================
-- Stored Procedures - Useful procedures
-- ====================================================================
USE TaskFlow;

DELIMITER $$

-- Procedure: Add member to project
CREATE PROCEDURE add_project_member(
    IN p_project_id INT,
    IN p_user_id INT,
    IN p_role ENUM('admin', 'editor', 'viewer'),
    IN p_can_edit BOOLEAN,
    IN p_can_delete BOOLEAN,
    IN p_can_invite BOOLEAN
)
BEGIN
    INSERT INTO ProjectMembers (
        project_id, user_id, role, can_edit, can_delete, can_invite
    ) VALUES (
        p_project_id, p_user_id, p_role, p_can_edit, p_can_delete, p_can_invite
    );

    -- Create notification for the user
    INSERT INTO Notification (user_id, type, title, message, related_project_id)
    SELECT
        p_user_id,
        'invitation',
        'Added to New Project',
        CONCAT('You have been added to project: ', p.name),
        p_project_id
    FROM Project p
    WHERE p.project_id = p_project_id;
END$$

-- Procedure: Get user's tasks by status
CREATE PROCEDURE get_user_tasks(
    IN p_user_id INT,
    IN p_status VARCHAR(20)
)
BEGIN
    IF p_status IS NULL OR p_status = '' THEN
        SELECT * FROM task_details WHERE assignee_email = (SELECT email FROM User WHERE user_id = p_user_id);
    ELSE
        SELECT * FROM task_details
        WHERE assignee_email = (SELECT email FROM User WHERE user_id = p_user_id)
          AND status = p_status;
    END IF;
END$$

-- Procedure: Update task status and create notification
CREATE PROCEDURE update_task_status(
    IN p_task_id INT,
    IN p_new_status ENUM('pending', 'in_progress', 'completed')
)
BEGIN
    DECLARE v_assigned_by INT;
    DECLARE v_task_title VARCHAR(255);

    -- Get task information
    SELECT assigned_by, title INTO v_assigned_by, v_task_title
    FROM Task
    WHERE task_id = p_task_id;

    -- Update status
    UPDATE Task
    SET status = p_new_status
    WHERE task_id = p_task_id;

    -- Create notification if task is completed
    IF p_new_status = 'completed' AND v_assigned_by IS NOT NULL THEN
        INSERT INTO Notification (user_id, type, title, message, related_task_id)
        VALUES (
            v_assigned_by,
            'update',
            'Task Completed',
            CONCAT('Task "', v_task_title, '" has been completed'),
            p_task_id
        );
    END IF;
END$$

DELIMITER ;

DELIMITER $$

CREATE PROCEDURE GetProjectsUserIsMemberNotCreator(IN p_user_id INT)
BEGIN
    SELECT
        P.project_id,
        P.name,
        P.description,
        P.status,
        P.progress_percent,
        P.deadline,
        P.created_by,
        PM.role,
        PM.joined_at
    FROM Project AS P
    INNER JOIN ProjectMembers AS PM
        ON P.project_id = PM.project_id
    WHERE PM.user_id = p_user_id
      AND P.created_by <> p_user_id;
END$$

DELIMITER ;
