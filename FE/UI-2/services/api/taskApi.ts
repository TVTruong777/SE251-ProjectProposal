import type { Task } from '../../components/TaskCard';

// API Base URL - Replace with your actual backend URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// API Response types
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface ApiError {
  success: false;
  message: string;
  error?: string;
}

/**
 * Task API Service
 * Handles all task-related API calls to the backend
 */
export class TaskAPI {
  private static async fetchApi<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = localStorage.getItem('authToken'); // Get auth token from localStorage

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.message || 'API request failed');
    }

    return response.json();
  }

  /**
   * Get all tasks for a project
   * GET /tasks/:projectId
   */
  static async getTasks(projectId: string): Promise<Task[]> {
    try {
      const response = await this.fetchApi<ApiResponse<Task[]>>(
        `/tasks/${projectId}`,
        { method: 'GET' }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching tasks:', error);
      throw error;
    }
  }

  /**
   * Create a new task
   * POST /tasks
   */
  static async createTask(taskData: Omit<Task, 'id' | 'createdAt'>): Promise<Task> {
    try {
      const response = await this.fetchApi<ApiResponse<Task>>(
        '/tasks',
        {
          method: 'POST',
          body: JSON.stringify(taskData),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  }

  /**
   * Update an existing task
   * PUT /tasks/:taskId
   */
  static async updateTask(
    taskId: string,
    taskData: Partial<Task>
  ): Promise<Task> {
    try {
      const response = await this.fetchApi<ApiResponse<Task>>(
        `/tasks/${taskId}`,
        {
          method: 'PUT',
          body: JSON.stringify(taskData),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    }
  }

  /**
   * Update task status (for drag and drop)
   * PATCH /tasks/:taskId/status
   */
  static async updateTaskStatus(
    taskId: string,
    newStatus: Task['status']
  ): Promise<Task> {
    try {
      const response = await this.fetchApi<ApiResponse<Task>>(
        `/tasks/${taskId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus }),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error updating task status:', error);
      throw error;
    }
  }

  /**
   * Delete a task
   * DELETE /tasks/:taskId
   */
  static async deleteTask(taskId: string): Promise<void> {
    try {
      await this.fetchApi<ApiResponse<void>>(
        `/tasks/${taskId}`,
        { method: 'DELETE' }
      );
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }

  /**
   * Assign members to a task
   * POST /tasks/:taskId/assignees
   */
  static async assignMembers(
    taskId: string,
    memberIds: string[]
  ): Promise<Task> {
    try {
      const response = await this.fetchApi<ApiResponse<Task>>(
        `/tasks/${taskId}/assignees`,
        {
          method: 'POST',
          body: JSON.stringify({ memberIds }),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error assigning members:', error);
      throw error;
    }
  }

  /**
   * Get task statistics for dashboard
   * GET /tasks/:projectId/stats
   */
  static async getTaskStats(projectId: string): Promise<{
    total: number;
    completed: number;
    inProgress: number;
    overdue: number;
    byPriority: Record<Task['priority'], number>;
    byStatus: Record<Task['status'], number>;
  }> {
    try {
      const response = await this.fetchApi<ApiResponse<any>>(
        `/tasks/${projectId}/stats`,
        { method: 'GET' }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching task stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const taskApi = TaskAPI;
