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
          localStorage.removeItem('userAvatar');
          return;
        }
        const serverUser = await res.json();
        const name = serverUser.full_name || savedUserName;
        const email = serverUser.email || savedUserEmail;
        const avatar = serverUser.avatar_url || localStorage.getItem('userAvatar') || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`;
        const normalized = { name, email, avatar };
        setUser(normalized);
        try {
          if (avatar) localStorage.setItem('userAvatar', avatar);
        } catch (e) {}
      } catch (err) {
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('userAvatar');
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

    // After login, fetch canonical user from server to get avatar and full profile
    (async () => {
      try {
        const res = await fetch('/api/user/me', { credentials: 'include' });
        if (!res.ok) return; // keep the optimistic state if server call fails
        const serverUser = await res.json();
        const name = serverUser.full_name || loggedInUser.name;
        const email = serverUser.email || loggedInUser.email;
        const avatar = serverUser.avatar_url || localStorage.getItem('userAvatar') || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`;
        const normalized = { name, email, avatar } as User;
        setUser(normalized);
        try { if (avatar) localStorage.setItem('userAvatar', avatar); } catch (e) {}
      } catch (e) {
        // noop
      }
    })();
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    setActiveTab('dashboard');
  };

  const handleUpdateUser = (updatedUser: User) => {
    // Normalize avatar fields: accept `avatar_url` from backend or `avatar` used in UI
    const normalized = {
      name: updatedUser.full_name || updatedUser.name,
      email: updatedUser.email,
      avatar: (updatedUser as any).avatar_url || (updatedUser as any).avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(updatedUser.full_name || updatedUser.name)}&background=random`,
      ...updatedUser,
    } as User;
    setUser(normalized);
    try {
      localStorage.setItem('userAvatar', normalized.avatar || '');
      localStorage.setItem('userName', normalized.name || '');
    } catch (e) {}
  };

  // Show login page if user is not authenticated
  if (!user) {
    return <Login onLogin={(user: User) => handleLogin(user)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="app-container">
          <div className="flex justify-between items-center h-16">
              <button
                onClick={() => {
                  setActiveTab('dashboard');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label="Go to TaskFlow home"
                data-slot="button"
                className="brand-button flex items-center gap-3 pop"
              >
                <div className="w-11 h-11 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center shadow-sm">
                  <FolderKanban className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <h1 className="text-lg font-semibold">TaskFlow</h1>
                  <p className="text-xs text-gray-500">Manage projects, tasks and collaboration</p>
                </div>
              </button>
            <div className="flex items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button data-slot="button" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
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

      <div className="app-container py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Navigation */}
          <aside className="lg:w-64 flex-shrink-0">
            <nav className="sidebar rounded-xl p-2 space-y-1">
              <button
                data-active={activeTab === 'dashboard' ? 'true' : undefined}
                onClick={() => setActiveTab('dashboard')}
                data-slot="button"
                className={`nav-item nav-dashboard w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Dashboard</span>
              </button>
              <button
                data-active={activeTab === 'projects' ? 'true' : undefined}
                onClick={() => setActiveTab('projects')}
                data-slot="button"
                className={`nav-item nav-projects w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'projects'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FolderKanban className="w-5 h-5" />
                <span>Projects</span>
              </button>
              <button
                data-active={activeTab === 'tasks' ? 'true' : undefined}
                onClick={() => setActiveTab('tasks')}
                data-slot="button"
                className={`nav-item nav-tasks w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === 'tasks'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <ListTodo className="w-5 h-5" />
                <span>Tasks</span>
              </button>
              <button
                data-active={activeTab === 'notifications' ? 'true' : undefined}
                onClick={() => setActiveTab('notifications')}
                data-slot="button"
                className={`nav-item nav-notifications w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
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
                data-active={activeTab === 'edit' ? 'true' : undefined}
                onClick={() => setActiveTab('edit')}
                data-slot="button"
                className={`nav-item nav-edit w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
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
