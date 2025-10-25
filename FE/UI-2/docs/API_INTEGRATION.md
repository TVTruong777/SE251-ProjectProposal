# 📚 API Integration Guide - Task Management System

## 📋 Tổng Quan (Overview)

Tài liệu này hướng dẫn cách tích hợp backend API cho hệ thống quản lý nhiệm vụ.

## 🏗️ Cấu Trúc API (API Structure)

### Base URL
```
Development: http://localhost:3001/api
Production: https://your-api-domain.com/api
```

### Authentication
Tất cả các API requests (trừ login/register) yêu cầu JWT token trong header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🔐 Authentication APIs

### 1. **Login**
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "fullName": "John Doe",
      "avatar": "https://..."
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 2. **Register**
```http
POST /auth/register
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "user@example.com",
  "password": "password123"
}
```

### 3. **OAuth Login**
```http
GET /auth/oauth/google
GET /auth/oauth/github
```

---

## 📝 Task APIs

### 1. **Get All Tasks**
```http
GET /tasks/:projectId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "task_123",
      "title": "Design system architecture",
      "description": "Create comprehensive documentation",
      "status": "todo",
      "priority": "high",
      "assignees": [
        {
          "id": "user_1",
          "name": "Alice Johnson",
          "avatar": "https://..."
        }
      ],
      "dueDate": "2025-10-28",
      "tags": ["architecture", "documentation"],
      "projectId": "proj_123",
      "createdAt": "2025-10-20T10:00:00Z"
    }
  ]
}
```

### 2. **Create Task**
```http
POST /tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "New Task",
  "description": "Task description",
  "status": "todo",
  "priority": "medium",
  "assignees": [
    { "id": "user_1", "name": "Alice" }
  ],
  "dueDate": "2025-11-01",
  "tags": ["frontend"],
  "projectId": "proj_123"
}
```

### 3. **Update Task**
```http
PUT /tasks/:taskId
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated title",
  "status": "in-progress",
  "priority": "high"
}
```

### 4. **Update Task Status** (for drag & drop)
```http
PATCH /tasks/:taskId/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "done"
}
```

### 5. **Delete Task**
```http
DELETE /tasks/:taskId
Authorization: Bearer <token>
```

### 6. **Get Task Statistics**
```http
GET /tasks/:projectId/stats
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 25,
    "completed": 10,
    "inProgress": 8,
    "overdue": 3,
    "byPriority": {
      "urgent": 2,
      "high": 5,
      "medium": 12,
      "low": 6
    },
    "byStatus": {
      "todo": 7,
      "in-progress": 8,
      "review": 0,
      "done": 10
    }
  }
}
```

---

## 📁 Project APIs

### 1. **Get All Projects**
```http
GET /projects
Authorization: Bearer <token>
```

### 2. **Create Project**
```http
POST /projects
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Website Redesign",
  "description": "Complete website overhaul",
  "color": "#1E40AF",
  "invites": ["user@example.com"]
}
```

### 3. **Get Project Members**
```http
GET /projects/:projectId/members
Authorization: Bearer <token>
```

---

## 💻 Cách Sử Dụng Trong Code (Usage in Code)

### 1. **Setup Environment Variables**
Tạo file `.env` trong root project:
```bash
REACT_APP_API_URL=http://localhost:3001/api
```

### 2. **Sử dụng Task API Service**
```typescript
import { taskApi } from './services/api';

// Get all tasks
const tasks = await taskApi.getTasks('project_123');

// Create task
const newTask = await taskApi.createTask({
  title: 'New Task',
  description: 'Description',
  status: 'todo',
  priority: 'medium',
  assignees: [],
  dueDate: '2025-11-01',
  tags: ['frontend'],
  projectId: 'project_123'
});

// Update task status
await taskApi.updateTaskStatus('task_123', 'done');

// Delete task
await taskApi.deleteTask('task_123');
```

### 3. **Sử dụng Custom Hook**
```typescript
import { useTasks } from './hooks/useTasks';

function MyComponent() {
  const { 
    tasks, 
    loading, 
    error, 
    createTask, 
    updateTaskStatus, 
    deleteTask 
  } = useTasks('project_123');

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {tasks.map(task => (
        <TaskCard key={task.id} task={task} />
      ))}
    </div>
  );
}
```

---

## 🔧 Backend Requirements (Yêu Cầu Backend)

Backend cần implement các endpoints sau:

### Database Schema

**Users Table:**
```sql
CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Projects Table:**
```sql
CREATE TABLE projects (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  color VARCHAR(7) NOT NULL,
  created_by VARCHAR(255) REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Tasks Table:**
```sql
CREATE TABLE tasks (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('todo', 'in-progress', 'review', 'done') DEFAULT 'todo',
  priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
  due_date DATE NOT NULL,
  project_id VARCHAR(255) REFERENCES projects(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task_Assignees Table:**
```sql
CREATE TABLE task_assignees (
  task_id VARCHAR(255) REFERENCES tasks(id),
  user_id VARCHAR(255) REFERENCES users(id),
  PRIMARY KEY (task_id, user_id)
);
```

---

## 🚀 Testing API

### Sử dụng cURL:
```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Get tasks
curl -X GET http://localhost:3001/api/tasks/project_123 \
  -H "Authorization: Bearer YOUR_TOKEN"

# Create task
curl -X POST http://localhost:3001/api/tasks \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Task",
    "status": "todo",
    "priority": "high",
    "projectId": "project_123",
    "dueDate": "2025-11-01"
  }'
```

---

## 📦 Các File Đã Tạo (Created Files)

1. **`/services/api/taskApi.ts`** - Task API service
2. **`/services/api/projectApi.ts`** - Project API service
3. **`/services/api/authApi.ts`** - Authentication API service
4. **`/services/api/index.ts`** - Export tất cả services
5. **`/hooks/useTasks.ts`** - Custom React hook cho tasks
6. **`/docs/API_INTEGRATION.md`** - Tài liệu này

---

## ⚠️ Lưu Ý Quan Trọng (Important Notes)

1. **Hiện tại app đang dùng MOCK DATA** - API chưa được connect
2. **Để connect API thật:**
   - Tạo backend server với các endpoints trên
   - Set `REACT_APP_API_URL` trong file `.env`
   - API sẽ tự động được gọi thay vì mock data
3. **Error Handling:** App sẽ fallback về mock data nếu API fails
4. **Authentication:** Token được lưu trong `localStorage`

---

## 📞 Support

Nếu cần hỗ trợ thêm về API integration, vui lòng tạo issue hoặc liên hệ team.
