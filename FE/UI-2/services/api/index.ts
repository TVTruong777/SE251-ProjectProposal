/**
 * API Services Index
 * Central export point for all API services
 */

export { taskApi, TaskAPI } from './taskApi';
export { projectApi, ProjectAPI } from './projectApi';
export { authApi, AuthAPI } from './authApi';

// API Configuration
export const API_CONFIG = {
  baseUrl: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  timeout: 30000, // 30 seconds
};
