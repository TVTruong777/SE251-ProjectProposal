/**
 * Project API Service
 * Handles all project-related API calls
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  memberCount: number;
  members: { id: string; name: string; avatar?: string }[];
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export class ProjectAPI {
  private static async fetchApi<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = localStorage.getItem('authToken');

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'API request failed');
    }

    return response.json();
  }

  /**
   * Get all projects for current user
   * GET /projects
   */
  static async getProjects(): Promise<Project[]> {
    try {
      const response = await this.fetchApi<ApiResponse<Project[]>>(
        '/projects',
        { method: 'GET' }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching projects:', error);
      throw error;
    }
  }

  /**
   * Get a single project by ID
   * GET /projects/:projectId
   */
  static async getProject(projectId: string): Promise<Project> {
    try {
      const response = await this.fetchApi<ApiResponse<Project>>(
        `/projects/${projectId}`,
        { method: 'GET' }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching project:', error);
      throw error;
    }
  }

  /**
   * Create a new project
   * POST /projects
   */
  static async createProject(projectData: {
    name: string;
    description: string;
    color: string;
    invites: string[];
  }): Promise<Project> {
    try {
      const response = await this.fetchApi<ApiResponse<Project>>(
        '/projects',
        {
          method: 'POST',
          body: JSON.stringify(projectData),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  }

  /**
   * Update a project
   * PUT /projects/:projectId
   */
  static async updateProject(
    projectId: string,
    projectData: Partial<Project>
  ): Promise<Project> {
    try {
      const response = await this.fetchApi<ApiResponse<Project>>(
        `/projects/${projectId}`,
        {
          method: 'PUT',
          body: JSON.stringify(projectData),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  }

  /**
   * Delete a project
   * DELETE /projects/:projectId
   */
  static async deleteProject(projectId: string): Promise<void> {
    try {
      await this.fetchApi<ApiResponse<void>>(
        `/projects/${projectId}`,
        { method: 'DELETE' }
      );
    } catch (error) {
      console.error('Error deleting project:', error);
      throw error;
    }
  }

  /**
   * Get project members
   * GET /projects/:projectId/members
   */
  static async getProjectMembers(projectId: string): Promise<any[]> {
    try {
      const response = await this.fetchApi<ApiResponse<any[]>>(
        `/projects/${projectId}/members`,
        { method: 'GET' }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching project members:', error);
      throw error;
    }
  }

  /**
   * Add member to project
   * POST /projects/:projectId/members
   */
  static async addMember(
    projectId: string,
    memberData: { email: string; role: string }
  ): Promise<any> {
    try {
      const response = await this.fetchApi<ApiResponse<any>>(
        `/projects/${projectId}/members`,
        {
          method: 'POST',
          body: JSON.stringify(memberData),
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error adding member:', error);
      throw error;
    }
  }
}

export const projectApi = ProjectAPI;
