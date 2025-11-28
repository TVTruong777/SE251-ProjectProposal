-- ==========================================
-- FORCE DROP ALL TABLES
-- ==========================================

DROP TABLE IF EXISTS Message CASCADE;
DROP TABLE IF EXISTS ProjectMessage CASCADE;
DROP TABLE IF EXISTS Notifications CASCADE;
DROP TABLE IF EXISTS Invitations CASCADE;
DROP TABLE IF EXISTS Attachments CASCADE;
DROP TABLE IF EXISTS Submissions CASCADE;
DROP TABLE IF EXISTS Tasks CASCADE;
DROP TABLE IF EXISTS ProjectMember CASCADE;
DROP TABLE IF EXISTS Projects CASCADE;
DROP TABLE IF EXISTS Users CASCADE;

-- ==========================================
-- FORCE DISCONNECT USERS AND DROP DATABASE
-- ==========================================

SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'database_webapp';

DROP DATABASE IF EXISTS database_webapp;
