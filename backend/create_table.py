import pymysql

# Connect to database
connection = pymysql.connect(
    host='localhost',
    user='root',
    password='root',
    database='TaskFlow',
    port=3306
)

try:
    with connection.cursor() as cursor:
        # Create MessageAttachment table
        sql = """
        CREATE TABLE IF NOT EXISTS MessageAttachment (
            id INT AUTO_INCREMENT PRIMARY KEY,
            message_id INT NOT NULL,
            attachment_id INT NOT NULL,
            FOREIGN KEY (message_id) REFERENCES Message(message_id) ON DELETE CASCADE,
            FOREIGN KEY (attachment_id) REFERENCES Attachment(attachment_id) ON DELETE CASCADE,
            UNIQUE KEY unique_message_attachment (message_id, attachment_id)
        );
        """
        cursor.execute(sql)
        connection.commit()
        print("✅ MessageAttachment table created successfully!")
        
finally:
    connection.close()
