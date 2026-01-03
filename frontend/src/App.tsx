import React, { useState, useEffect } from 'react';
import { Bell, LayoutDashboard, FolderKanban, ListTodo, Settings, LogOut, User as UserIcon } from 'lucide-react';
import { Button } from './components/ui/button';
import { toast, Toaster } from 'sonner';
import axios from 'axios';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './components/ui/dropdown-menu';
import Dashboard from './components/Dashboard';
import Projects from './components/Projects';
import Tasks from './components/Tasks';
import Edit from './components/Edit';
import Profile from './components/Profile';
import Login from './components/Login';
import Notifications from './components/Notifications';

interface User {
  name: string;
  email: string;
  avatar: string;
  full_name?: string;
  avatar_url?: string;
  phone?: string;
  location?: string;
  job_title?: string;
  bio?: string;
  join_date?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load user from localStorage on mount
  useEffect(() => {
    const initUserFromStorage = async () => {
      const savedUserEmail = localStorage.getItem('userEmail');
      const savedUserName = localStorage.getItem('userName');

      // Guard against literal string "undefined" stored in localStorage
      const isValidString = (s: string | null) => s !== null && s !== 'undefined' && s !== '';

      if (!isValidString(savedUserEmail) || !isValidString(savedUserName)) {
        // Nothing useful stored
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        return;
      }

      // Verify server-side session is still valid and get canonical user info
      try {
        const res = await fetch('/api/user/me', { credentials: 'include' });
        if (!res.ok) {
          // server doesn't recognize a session — clear stored values
          localStorage.removeItem('userEmail');
          localStorage.removeItem('userName');
          return;
        }
        const serverUser = await res.json();
        const name = serverUser.full_name || savedUserName;
        const email = serverUser.email || savedUserEmail;
        setUser({
          name,
          email,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
        });
      } catch (err) {
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
      }
    };

    initUserFromStorage();
  }, []);

  // Fetch unread notification count
  useEffect(() => {
    if (!user) return;
    
    const fetchUnreadCount = async () => {
      try {
        const response = await axios.get('/api/notification/unread-count', {
          withCredentials: true
        });
        setUnreadCount(response.data.count);
      } catch (error) {
        console.error('Failed to fetch unread count:', error);
      }
    };
    
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [user]);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem('userEmail', loggedInUser.email);
    localStorage.setItem('userName', loggedInUser.name);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    setActiveTab('dashboard');
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  // Show login page if user is not authenticated
  if (!user) {
    return <Login onLogin={(user: User) => handleLogin(user)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <FolderKanban className="w-6 h-6 text-white" />
              </div>
              <h1>TaskFlow</h1>
            </div>
            <div className="flex items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                    <div className="text-right hidden sm:block">
                      <p className="text-sm text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-600">{user.email}</p>
                    </div>
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Personal Profile</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveTab('profile')}>
                    <UserIcon className="w-4 h-4 mr-2" />
                    User Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="w-4 h-4 mr-2" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Navigation */}
          <aside className="lg:w-64 flex-shrink-0">
            <nav className="bg-white rounded-xl border border-gray-200 p-2 space-y-1">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => setActiveTab('projects')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'projects'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FolderKanban className="w-5 h-5" />
                <span>Projects</span>
              </button>
              <button
                onClick={() => setActiveTab('tasks')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'tasks'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <ListTodo className="w-5 h-5" />
                <span>Tasks</span>
              </button>
              <button
                onClick={() => setActiveTab('notifications')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'notifications'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Bell className="w-5 h-5" />
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('edit')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'edit'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Settings className="w-5 h-5" />
                <span>Edit & Permissions</span>
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'projects' && <Projects />}
            {activeTab === 'tasks' && <Tasks />}
            {activeTab === 'notifications' && (
              <Notifications 
                onNavigate={setActiveTab} 
                onUnreadCountChange={setUnreadCount}
              />
            )}
            {activeTab === 'edit' && <Edit />}
            {activeTab === 'profile' && <Profile user={user} onUpdateUser={handleUpdateUser} />}
          </main>
        </div>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}
