-- Active: 1765211639001@@127.0.0.1@3306@TaskFlow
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

DELIMITER //

CREATE PROCEDURE GetProjectDetails(IN p_project_id INT)
BEGIN
    -- 1. Project Summary (Project, Status, Deadline, Description, Progress)
    SELECT
        P.project_id AS id,
        P.name,
        P.description,
        P.status,
        DATE_FORMAT(P.deadline, '%Y-%m-%d') AS deadline, -- Format date as per UI
        P.progress_percent
    FROM
        Project P
    WHERE
        P.project_id = p_project_id;

    -- 2. Task Summary (Total Tasks and Completed Tasks)
    SELECT
        COUNT(T.task_id) AS total_tasks,
        SUM(CASE WHEN T.status = 'completed' THEN 1 ELSE 0 END) AS completed_tasks
    FROM
        Task T
    WHERE
        T.project_id = p_project_id;

    -- 3. Team Members Progress (Name, Job Title, Tasks Done / Total Assigned)
    SELECT
        U.user_id,
        PM.initials,
        U.full_name,
        U.job_title,
        -- Calculate total tasks assigned to the user within this project
        (
            SELECT COUNT(T1.task_id)
            FROM Task T1
            WHERE T1.project_id = p_project_id AND T1.assignee_id = U.user_id
        ) AS total_assigned_tasks,
        -- Calculate completed tasks assigned to the user within this project
        (
            SELECT COUNT(T2.task_id)
            FROM Task T2
            WHERE T2.project_id = p_project_id AND T2.assignee_id = U.user_id AND T2.status = 'completed'
        ) AS completed_tasks
    FROM
        ProjectMembers PM
    INNER JOIN
        User U ON PM.user_id = U.user_id
    WHERE
        PM.project_id = p_project_id
    ORDER BY
        U.full_name;

    -- 4. Project Attachments List
    SELECT
        A.attachment_id,
        A.name AS file_name,
        A.file_type,
        A.file_size,
        A.file_url,
        U.full_name AS uploaded_by_name,
        A.uploaded_at
    FROM
        Attachment A
    INNER JOIN
        User U ON A.uploaded_by = U.user_id
    WHERE
        A.project_id = p_project_id
    ORDER BY
        A.uploaded_at DESC;

END //

DELIMITER ;

DELIMITER //

CREATE PROCEDURE GetUserUpcomingTasks(IN target_user_id INT)
BEGIN
    SELECT
        t.task_id,
        t.title,
        p.name AS project_name,
        t.priority,
        t.due_date,
        t.status,
        -- Scoring Logic: High (3), Medium (2), Low (1)
        CASE
            WHEN t.priority = 'high' THEN 3
            WHEN t.priority = 'medium' THEN 2
            WHEN t.priority = 'low' THEN 1
            ELSE 0
        END AS priority_weight
    FROM Task t
    JOIN Project p ON t.project_id = p.project_id
    WHERE t.assignee_id = target_user_id
      AND t.status != 'completed'
      -- Includes overdue tasks and future tasks,
      -- prioritizing those with the closest/most past-due dates.
    ORDER BY
        priority_weight DESC,
        t.due_date ASC
    LIMIT 3;
END //

DELIMITER ;
