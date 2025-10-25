/**
 * Authentication API Service
 * Handles user authentication and authorization
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

interface LoginRequest {
  email: string;
  password: string;
}

interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

interface AuthResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      email: string;
      fullName: string;
      avatar?: string;
    };
    token: string;
  };
  message?: string;
}

export class AuthAPI {
  private static async fetchApi<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Authentication failed');
    }

    return response.json();
  }

  /**
   * Login user
   * POST /auth/login
   */
  static async login(credentials: LoginRequest): Promise<AuthResponse['data']> {
    try {
      const response = await this.fetchApi<AuthResponse>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(credentials),
        }
      );

      // Store token in localStorage
      localStorage.setItem('authToken', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      return response.data;
    } catch (error) {
      console.error('Error during login:', error);
      throw error;
    }
  }

  /**
   * Register new user
   * POST /auth/register
   */
  static async register(userData: RegisterRequest): Promise<AuthResponse['data']> {
    try {
      const response = await this.fetchApi<AuthResponse>(
        '/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(userData),
        }
      );

      // Store token in localStorage
      localStorage.setItem('authToken', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      return response.data;
    } catch (error) {
      console.error('Error during registration:', error);
      throw error;
    }
  }

  /**
   * Logout user
   * POST /auth/logout
   */
  static async logout(): Promise<void> {
    try {
      const token = localStorage.getItem('authToken');
      
      if (token) {
        await this.fetchApi('/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      // Clear local storage
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    } catch (error) {
      console.error('Error during logout:', error);
      // Clear storage anyway
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    }
  }

  /**
   * OAuth login (Google/GitHub)
   * GET /auth/oauth/:provider
   */
  static async oAuthLogin(provider: 'google' | 'github'): Promise<void> {
    window.location.href = `${API_BASE_URL}/auth/oauth/${provider}`;
  }

  /**
   * Verify token and get current user
   * GET /auth/me
   */
  static async getCurrentUser(): Promise<AuthResponse['data']['user']> {
    try {
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await this.fetchApi<{ success: boolean; data: AuthResponse['data']['user'] }>(
        '/auth/me',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error fetching current user:', error);
      throw error;
    }
  }

  /**
   * Check if user is authenticated
   */
  static isAuthenticated(): boolean {
    return !!localStorage.getItem('authToken');
  }

  /**
   * Get stored user data
   */
  static getStoredUser(): AuthResponse['data']['user'] | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }
}

export const authApi = AuthAPI;
