import { useState } from 'react';
import { AuthPage } from './components/AuthPage';
import { ProjectGroupsPage } from './components/ProjectGroupsPage';
import { AssignRolesPage } from './components/AssignRolesPage';
import { TaskDashboard } from './components/TaskDashboard';
import { TaskBoardPage } from './components/TaskBoardPage';
import { Toaster } from './components/ui/sonner';
import type { Task } from './components/TaskCard';

type Page = 'auth' | 'projects' | 'roles' | 'task-dashboard' | 'task-board';

// Mock tasks for demonstration
const mockTasks: Task[] = [
  {
    id: '1',
    title: 'Design system architecture',
    description: 'Create comprehensive system architecture documentation',
    status: 'todo',
    priority: 'high',
    assignees: [
      { id: '1', name: 'Alice Johnson' },
      { id: '2', name: 'Bob Smith' }
    ],
    dueDate: '2025-10-28',
    tags: ['architecture', 'documentation'],
    projectId: '1',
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
    projectId: '1',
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
      { id: '5', name: 'Emma Davis' }
    ],
    dueDate: '2025-10-27',
    tags: ['design', 'UI'],
    projectId: '1',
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
    projectId: '1',
    createdAt: '2025-10-19',
  },
];

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('auth');
  const [selectedProject, setSelectedProject] = useState<{ id: string; name: string } | null>(null);

  const handleLogin = () => {
    setCurrentPage('projects');
  };

  const handleLogout = () => {
    setCurrentPage('auth');
    setSelectedProject(null);
  };

  const handleSelectProject = (projectId: string) => {
    setSelectedProject({ id: projectId, name: 'Sample Project' });
    setCurrentPage('roles');
  };

  const handleViewTaskDashboard = (projectId: string, projectName: string) => {
    setSelectedProject({ id: projectId, name: projectName });
    setCurrentPage('task-dashboard');
  };

  const handleViewTaskBoard = () => {
    setCurrentPage('task-board');
  };

  const handleBackToProjects = () => {
    setCurrentPage('projects');
    setSelectedProject(null);
  };

  const handleBackToDashboard = () => {
    setCurrentPage('task-dashboard');
  };

  return (
    <>
      {currentPage === 'auth' && <AuthPage onLogin={handleLogin} />}
      {currentPage === 'projects' && (
        <ProjectGroupsPage
          onSelectProject={handleSelectProject}
          onViewTasks={handleViewTaskDashboard}
          onLogout={handleLogout}
        />
      )}
      {currentPage === 'roles' && (
        <AssignRolesPage onBack={handleBackToProjects} />
      )}
      {currentPage === 'task-dashboard' && selectedProject && (
        <TaskDashboard
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          tasks={mockTasks}
          onBack={handleBackToProjects}
          onViewBoard={handleViewTaskBoard}
        />
      )}
      {currentPage === 'task-board' && selectedProject && (
        <TaskBoardPage
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          onBack={handleBackToDashboard}
        />
      )}
      <Toaster />
    </>
  );
}