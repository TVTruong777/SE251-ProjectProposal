-- Active: 1765211639001@@127.0.0.1@3306@TaskFlow
-- Create MessageAttachment junction table
CREATE TABLE IF NOT EXISTS MessageAttachment (
    id INT AUTO_INCREMENT PRIMARY KEY,
    message_id INT NOT NULL,
    attachment_id INT NOT NULL,
    FOREIGN KEY (message_id) REFERENCES Message(message_id) ON DELETE CASCADE,
    FOREIGN KEY (attachment_id) REFERENCES Attachment(attachment_id) ON DELETE CASCADE,
    UNIQUE KEY unique_message_attachment (message_id, attachment_id)
);
