import { useState, useEffect, useCallback } from 'react';
import { taskApi } from '../services/api';
import type { Task } from '../components/TaskCard';
import { toast } from 'sonner@2.0.3';

/**
 * Custom hook for managing tasks with API integration
 * Usage: const { tasks, loading, error, createTask, updateTask, deleteTask } = useTasks(projectId);
 */
export function useTasks(projectId: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch tasks on mount and when projectId changes
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskApi.getTasks(projectId);
      setTasks(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch tasks';
      setError(errorMessage);
      toast.error(errorMessage);
      
      // Fallback to mock data if API fails
      console.warn('Using mock data due to API error');
      setTasks(getMockTasks(projectId));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Create a new task
  const createTask = useCallback(async (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    try {
      const newTask = await taskApi.createTask(taskData);
      setTasks((prev) => [newTask, ...prev]);
      toast.success('Task created successfully');
      return newTask;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create task';
      toast.error(errorMessage);
      throw err;
    }
  }, []);

  // Update an existing task
  const updateTask = useCallback(async (taskId: string, taskData: Partial<Task>) => {
    try {
      const updatedTask = await taskApi.updateTask(taskId, taskData);
      setTasks((prev) => prev.map((task) => (task.id === taskId ? updatedTask : task)));
      toast.success('Task updated successfully');
      return updatedTask;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update task';
      toast.error(errorMessage);
      throw err;
    }
  }, []);

  // Update task status (for drag and drop)
  const updateTaskStatus = useCallback(async (taskId: string, newStatus: Task['status']) => {
    try {
      // Optimistic update
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task))
      );

      await taskApi.updateTaskStatus(taskId, newStatus);
      toast.success('Task status updated');
    } catch (err) {
      // Revert on error
      await fetchTasks();
      const errorMessage = err instanceof Error ? err.message : 'Failed to update task status';
      toast.error(errorMessage);
      throw err;
    }
  }, [fetchTasks]);

  // Delete a task
  const deleteTask = useCallback(async (taskId: string) => {
    try {
      await taskApi.deleteTask(taskId);
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
      toast.success('Task deleted successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete task';
      toast.error(errorMessage);
      throw err;
    }
  }, []);

  // Refresh tasks
  const refresh = useCallback(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    error,
    createTask,
    updateTask,
    updateTaskStatus,
    deleteTask,
    refresh,
  };
}

// Mock data fallback
function getMockTasks(projectId: string): Task[] {
  return [
    {
      id: '1',
      title: 'Design system architecture',
      description: 'Create comprehensive system architecture documentation',
      status: 'todo',
      priority: 'high',
      assignees: [
        { id: '1', name: 'Alice Johnson' },
        { id: '2', name: 'Bob Smith' },
      ],
      dueDate: '2025-10-28',
      tags: ['architecture', 'documentation'],
      projectId,
      createdAt: '2025-10-20',
    },
    {
      id: '2',
      title: 'Implement authentication',
      description: 'Set up user authentication with OAuth',
      status: 'in-progress',
      priority: 'urgent',
      assignees: [{ id: '3', name: 'Carol White' }],
      dueDate: '2025-10-26',
      tags: ['backend', 'security'],
      projectId,
      createdAt: '2025-10-21',
    },
    {
      id: '3',
      title: 'Design UI mockups',
      description: 'Create high-fidelity mockups for main pages',
      status: 'review',
      priority: 'medium',
      assignees: [
        { id: '4', name: 'David Brown' },
        { id: '5', name: 'Emma Davis' },
      ],
      dueDate: '2025-10-27',
      tags: ['design', 'UI'],
      projectId,
      createdAt: '2025-10-22',
    },
    {
      id: '4',
      title: 'Set up CI/CD pipeline',
      description: 'Configure automated testing and deployment',
      status: 'done',
      priority: 'medium',
      assignees: [{ id: '2', name: 'Bob Smith' }],
      dueDate: '2025-10-24',
      tags: ['devops', 'automation'],
      projectId,
      createdAt: '2025-10-19',
    },
  ];
}
