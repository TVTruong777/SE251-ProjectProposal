import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Checkbox } from "./ui/checkbox";
import {
  Users,
  Calendar,
  TrendingUp,
  Lock,
  Crown,
  ChevronRight,
  Paperclip,
  FileText,
  Download,
  MessageSquare,
  Bot,
  X,
  Mail,
  UserPlus, Trash2, LogOut,
} from "lucide-react";
import React, { useState, useEffect, useCallback } from "react";
import Chatbot from "./Chatbot";
import Chat from "./Chat";

const API_BASE_URL = "/api/project";

interface Attachment {
  id: string;
  name: string;
  type: "pdf" | "doc" | "image" | "spreadsheet" | "other";
  size: string;
  uploadedBy: string;
  uploadedAt: string;
}

interface ProjectList {
  id: number; // Must be number, matching backend path /get_project_detail/{project_id}
  name: string;
  description: string;
  // Assuming the backend project model includes status, progress, and deadline
  progress: number;
  status: "active" | "on-hold" | "completed";
  deadline: string;
  // NOTE: Role will be derived on the frontend based on which endpoint it came from
}

// The comprehensive detail structure (for /get_project_detail/{project_id})
interface ProjectDetailsResponse {
    summary: { // Maps to the first result set of your SP
        id: number;
        name: string;
        description: string;
        progress_percent: number;
        status: "active" | "on-hold" | "completed";
        deadline: string;
        created_by_user_id: number; // Useful for determining 'owner' role
    };
    task_summary: { // Maps to the second result set
        total_tasks: number;
        completed_tasks: number;
    };
    team_progress: { // Maps to the third result set (array of members)
        user_id: number;
        full_name: string; // Or full name/display name
        role: string;
        completed_tasks: number;
        total_assigned_tasks: number;
    }[];
    attachments: { // Maps to the fourth result set (array of attachments)
        attachment_id: number;
        file_name: string;
        file_type: string; // The type from your DB (e.g., 'pdf', 'image')
        file_size: number; // Or a number of bytes you format later
        uploaded_by_name: string; // Name of the uploader
        uploaded_at: string; // Date/Time string
        file_url: string;
    }[];
}

interface Project {
  id: string;
  name: string;
  description: string;
  progress: number;
  status: "active" | "on-hold" | "completed";
  role: "owner" | "member";
  members?: Member[];
  tasks: {
    total: number;
    completed: number;
  } | Array<{title: string; description: string; status: string}>;
  deadline: string;
  attachments: Attachment[];
}

interface DisplayProject extends ProjectList {
    id: number; // Mapped from project_id
    name: string;
    description: string;
    progress: number; // Mapped from progress_percent
    status: "active" | "on-hold" | "completed";
    deadline: string;
    role: "owner" | "member";

    // Defaulted for list view:
    tasks: { total: number; completed: number };
    members: Member[];
    attachments: Attachment[];
}

interface Member {
  id: string;
  name: string;
  initials: string;
  role: string;
  completed_tasks: number;
  total_assigned_tasks: number;
  color: string;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
}

export default function Projects() {
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [chatbotProject, setChatbotProject] =
    useState<Project | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatProject, setChatProject] =
    useState<Project | null>(null);
  const [allProjects, setAllProjects] = useState<DisplayProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [projectTasks, setProjectTasks] = useState([]); // Store tasks for the selected project
  const [newTask, setNewTask] = useState({
      title: '',
      description: '',
      priority: 'medium',
      assignee_id: '',
      due_date: ''
    });

  // Fetch current user ID
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await fetch('/api/user/me', {
          credentials: 'include'
        });
        if (response.ok) {
          const userData = await response.json();
          setCurrentUserId(String(userData.user_id));
        }
      } catch (err) {
        console.error('Failed to fetch current user:', err);
      }
    };
    fetchCurrentUser();
  }, []);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
        const defaultTasks = { total: 0, completed: 0 };
        const defaultMembers: Member[] = [];
        const defaultAttachments: Attachment[] = [];

        // 1. Fetch Owned Projects
        const ownedResponse = await fetch(`${API_BASE_URL}/get_my_project`,{
            method: "GET",
            credentials: "include"
        });
        if (!ownedResponse.ok) throw new Error("Failed to fetch owned projects.");

        // Use 'any' temporarily or define a temporary interface to match the API keys
        const ownedData: any[] = await ownedResponse.json();

        const ownedList: DisplayProject[] = ownedData.map(p => ({
            // 🚨 FIX 1: Map project_id to id. Ensure p.progress_percent is mapped to p.progress
            id: p.project_id,
            name: p.name,
            description: p.description,
            status: p.status,
            progress: p.progress_percent,
            deadline: p.deadline,
            role: "owner", // Assuming projects from this endpoint are always 'owner' in the frontend context

            // 🚨 FIX 2: Add default structures to prevent initial render crash
            tasks: defaultTasks,
            members: Array.from({ length: p.member_count || 0 }, (_, i) => ({ 
                id: `placeholder-owner-${p.project_id}-${i}`, 
                name: '', 
                initials: '', 
                color: 'bg-gray-400', 
                role: '', 
                completed_tasks: 0,
                total_assigned_tasks: 0
            })),
            attachments: defaultAttachments,
        }));

        // 2. Fetch Joined Projects
        const joinedResponse = await fetch(`${API_BASE_URL}/get_joined_project`,{
            method: "GET",
            credentials: "include"
        });
        if (!joinedResponse.ok) throw new Error("Failed to fetch joined projects.");

        // Use 'any' temporarily or define a temporary interface to match the API keys
        const joinedData: any[] = await joinedResponse.json();

        const joinedList: DisplayProject[] = joinedData.map(p => ({
            // 🚨 FIX 1: Map project_id to id. Ensure p.progress_percent is mapped to p.progress
            id: p.project_id,
            name: p.name,
            description: p.description,
            status: p.status,
            progress: p.progress_percent,
            deadline: p.deadline,
            role: "member", // Set role based on the fetching endpoint

            // 🚨 FIX 2: Add default structures to prevent initial render crash
            tasks: defaultTasks,
            members: Array.from({ length: p.member_count || 0 }, (_, i) => ({ 
                id: `placeholder-${p.project_id}-${i}`, 
                name: '', 
                initials: '', 
                color: 'bg-gray-400', 
                role: '', 
                completed_tasks: 0,
                total_assigned_tasks: 0
            })),
            attachments: defaultAttachments,
        }));

        // 3. Combine and Set State
        setAllProjects([...ownedList, ...joinedList]);

    } catch (err) {
        setError((err as Error).message);
        console.error(err);
    } finally {
        setIsLoading(false);
    }
}, []);

  useEffect(() => {
      fetchProjects();
  }, [fetchProjects]);

  // If a navigation target was set by Notifications, open it
  useEffect(() => {
    try {
      const nav = localStorage.getItem('navigateProject');
      if (nav && allProjects.length > 0) {
        const pid = parseInt(nav, 10);
        const found = allProjects.find(p => Number(p.id) === pid);
        if (found) {
          // Open the project details
          handleProjectClick(found as any);
        }
        localStorage.removeItem('navigateProject');
      }
    } catch (e) {
      console.warn('Failed to navigate to project from notification', e);
    }
  }, [allProjects]);

  // New Project Dialog States
  const [isNewProjectDialogOpen, setIsNewProjectDialogOpen] =
    useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDescription, setNewProjectDescription] =
    useState("");
  const [newProjectDeadline, setNewProjectDeadline] =
    useState("");
  const [selectedContacts, setSelectedContacts] = useState<
    string[]
  >([]);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [addedNewMembers, setAddedNewMembers] = useState<
    Contact[]
  >([]);
  const [availableContacts, setAvailableContacts] = useState<
    Contact[]
  >([]);

  useEffect(() => {
  const fetchContacts = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/get_all_contacts`);

        if (!response.ok) {
          throw new Error('Failed to fetch contacts');
        }

        const backendContacts = await response.json();

        // Map backend response (full_name, email) to frontend interface (name, email, initials, color)
        const formattedContacts: Contact[] = backendContacts.map((contact: any, index: number) => {
          // Simple logic to generate initials and a color based on the index/email
          const initials = contact.full_name
            ? contact.full_name.split(' ').map((n: string) => n[0]).join('')
            : contact.email.substring(0, 2).toUpperCase();

          const colors = [
            "bg-blue-500",
            "bg-purple-500",
            "bg-green-500",
            "bg-orange-500",
            "bg-indigo-500",
            "bg-pink-500"
          ];

          return {
            // You will need to add 'id' to the User table/response later. For now, use email or index.
            // Since your backend returns full_name and email, let's use email as a temporary unique ID.
            id: contact.email,
            name: contact.full_name,
            email: contact.email,
            initials: initials,
            color: colors[index % colors.length], // Cycle through colors
          };
        });

        setAvailableContacts(formattedContacts);
      } catch (error) {
        console.error("Error fetching contacts:", error);
        // Handle UI error display (e.g., set an error state)
      }
    };

    fetchContacts();
  }, []);

  const handleProjectClick = async (project: DisplayProject) => {
      setIsLoading(true);
      try {
        // 1. Fetch project details
        const detailResponse = await fetch(`${API_BASE_URL}/get_project_detail/${project.id}`, {
          credentials: 'include'
        });

        if (!detailResponse.ok) throw new Error("Failed to fetch details");
        const data: ProjectDetailsResponse = await detailResponse.json();

        // 2. Fetch tasks for this project (using your new backend endpoint)
        await fetchTasks(project.id);

        // 3. Map with Safety Checks (Prevents white screen if data is missing)
        const fullProject: Project = {
          id: String(data.summary.id),
          name: data.summary.name || "Untitled",
          description: data.summary.description || "",
          progress: data.summary.progress_percent || 0,
          status: data.summary.status || "active",
          role: project.role,
          deadline: data.summary.deadline || "",
          tasks: {
            total: data.task_summary?.total_tasks || 0,
            completed: data.task_summary?.completed_tasks || 0,
          },
          members: (data.team_progress || []).map(m => ({
            id: String(m.user_id),
            name: m.full_name || "Unknown",
            initials: m.full_name ? m.full_name.split(' ').map(n => n[0]).join('').toUpperCase() : "?",
            role: m.role || "member",
            completed_tasks: m.completed_tasks || 0,
            total_assigned_tasks: m.total_assigned_tasks || 0,
            color: "bg-blue-500",
          })),
          attachments: (data.attachments || []).map(a => ({
            id: String(a.attachment_id),
            name: a.file_name,
            type: a.file_type as any,
            size: String(a.file_size),
            uploadedBy: a.uploaded_by_name,
            uploadedAt: a.uploaded_at,
          })),
        };

        setSelectedProject(fullProject);
        setIsDialogOpen(true);
      } catch (err) {
        console.error(err);
        alert("Could not load project details.");
      } finally {
        setIsLoading(false);
      }
  };

  if (isLoading) return <div>Loading projects...</div>;
  if (error) return <div>Error: {error}</div>;

  const ownedProjects = allProjects.filter((p) => p.role === "owner");
  const joinedProjects = allProjects.filter((p) => p.role === "member");


  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 border-green-200";
      case "on-hold":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "completed":
        return "bg-blue-100 text-blue-700 border-blue-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case "pdf":
      case "doc":
        return FileText;
      default:
        return Paperclip;
    }
  };

  const handleOpenChatbot = async (
    project: Project,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    
    // Fetch tasks and members for the project
    try {
      const [tasksRes, membersRes] = await Promise.all([
        fetch(`/api/task/projects/${project.id}/tasks`, {
          headers: { 'Content-Type': 'application/json' }
        }),
        fetch(`/api/project/project/${project.id}/team`, {
          headers: { 'Content-Type': 'application/json' }
        })
      ]);
      
      const tasks = tasksRes.ok ? await tasksRes.json() : [];
      const members = membersRes.ok ? await membersRes.json() : [];
      
      // Enrich project with full data
      setChatbotProject({
        ...project,
        tasks: tasks.map((t: any) => ({
          title: t.title,
          description: t.description || '',
          status: t.status || 'pending'
        })),
        members: members.map((m: any) => ({
          name: m.full_name || m.name || 'Unknown',
          role: m.role || 'member',
          id: m.user_id || m.id || '',
          initials: (m.full_name || m.name || 'U').substring(0, 2).toUpperCase(),
          color: 'bg-blue-500',
          completed_tasks: 0,
          total_assigned_tasks: 0
        }))
      });
    } catch (err) {
      console.error('Failed to fetch project details:', err);
      setChatbotProject(project);
    }
    
    setIsChatbotOpen(true);
  };

  const handleOpenChat = async (
    project: Project,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    
    // Fetch team members for the chat
    try {
      const membersRes = await fetch(`/api/project/project/${project.id}/team`, {
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      
      const members = membersRes.ok ? await membersRes.json() : [];
      
      console.log('Fetched members from API:', members);
      console.log('Members count:', members.length);
      
      const mappedMembers = members.map((m: any) => ({
        name: m.full_name || m.name || 'Unknown',
        role: m.role || 'member',
        id: String(m.user_id || m.id || ''), // Ensure string type
        initials: (m.full_name || m.name || 'U').substring(0, 2).toUpperCase(),
        color: 'bg-blue-500',
        online: Math.random() > 0.3
      }));
      
      console.log('Mapped members for Chat:', mappedMembers);
      
      setChatProject({
        ...project,
        members: mappedMembers
      });
    } catch (err) {
      console.error('Failed to fetch team members:', err);
      setChatProject(project);
    }
    
    setIsChatOpen(true);
  };

  const handleUploadAttachment = async () => {
    if (!attachmentFile || !selectedProject) return;

    console.log('DEBUG: selectedProject:', selectedProject);
    console.log('DEBUG: selectedProject.id:', selectedProject.id);
    console.log('DEBUG: typeof selectedProject.id:', typeof selectedProject.id);

    setIsUploadingAttachment(true);
    try {
      const formData = new FormData();
      formData.append('file', attachmentFile);

      const projectId = selectedProject.id;
      const url = `/api/upload/file?project_id=${projectId}`;
      
      console.log('Uploading to:', url);
      console.log('File:', attachmentFile.name, attachmentFile.type, attachmentFile.size);
      
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || JSON.stringify(errorData);
        } catch (e) {
          const text = await response.text();
          errorMessage = text || errorMessage;
        }
        console.error('Upload error response:', errorMessage);
        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log('Attachment uploaded:', result);

      // Add the new attachment to the project
      const newAttachment: Attachment = {
        id: result.attachment_id.toString(),
        name: attachmentFile.name,
        type: (attachmentFile.type.includes('pdf') ? 'pdf' : 
               attachmentFile.type.includes('word') ? 'doc' : 
               attachmentFile.type.includes('image') ? 'image' : 'other') as Attachment['type'],
        size: (attachmentFile.size / 1024).toFixed(1) + ' KB',
        uploadedBy: localStorage.getItem('userName') || 'You',
        uploadedAt: new Date().toLocaleDateString(),
      };

      setSelectedProject(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          attachments: [...prev.attachments, newAttachment]
        };
      });

      // Reset file input
      setAttachmentFile(null);
      
      // Refresh project list to update attachment count
      fetchProjects();
      
      alert('Attachment uploaded successfully!');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('Upload error:', errorMsg);
      alert(`Failed to upload attachment: ${errorMsg}`);
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handleToggleContact = (contactId: string) => {
    setSelectedContacts((prev) =>
      prev.includes(contactId)
        ? prev.filter((id) => id !== contactId)
        : [...prev, contactId],
    );
  };

  const handleAddNewMember = () => {
    if (!newMemberEmail || !newMemberEmail.includes("@"))
      return;

    const emailExists =
      availableContacts.some(
        (c) => c.email === newMemberEmail,
      ) ||
      addedNewMembers.some((m) => m.email === newMemberEmail);

    if (emailExists) {
      alert(
        "This email is already in your contacts or has been added.",
      );
      return;
    }

    const newMember: Contact = {
      id: `new-${Date.now()}`,
      name: newMemberEmail.split("@")[0],
      email: newMemberEmail,
      initials: newMemberEmail.substring(0, 2).toUpperCase(),
      color: "bg-gray-500",
    };

    setAddedNewMembers((prev) => [...prev, newMember]);
    setSelectedContacts((prev) => [...prev, newMember.id]);
    setNewMemberEmail("");
  };

  const handleRemoveNewMember = (memberId: string) => {
    setAddedNewMembers((prev) =>
      prev.filter((m) => m.id !== memberId),
    );
    setSelectedContacts((prev) =>
      prev.filter((id) => id !== memberId),
    );
  };

  const handleCreateProject = async () => {
    if (
      !newProjectName ||
      !newProjectDescription ||
      !newProjectDeadline
    ) {
      alert("Please fill in all required fields");
      return;
    }

    const selectedMemberEmails = allContacts
      .filter(contact => selectedContacts.includes(contact.id))
      .map(contact => contact.email);

    const projectPayload = {
      name: newProjectName,
      description: newProjectDescription,
      deadline: newProjectDeadline + "T00:00:00",
      // Send the list of emails to the updated backend schema
      selected_member_emails: selectedMemberEmails
    };

    try {
      const response = await fetch(`${API_BASE_URL}/`, {
            method: "POST",
            credentials: "include", // <--- Necessary for sending cookies across different ports
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(projectPayload)
        });

      if (!response.ok) {
        // Get error message from the backend if available
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create project');
      }

      const createdProject = await response.json();
      console.log("Project created successfully:", createdProject);

      // Reset form and close dialog upon success
      setNewProjectName("");
      setNewProjectDescription("");
      setNewProjectDeadline("");
      setSelectedContacts([]);
      setAddedNewMembers([]);
      setIsNewProjectDialogOpen(false);

      alert(`Project '${createdProject.name}' created successfully!`);

    } catch (error) {
      console.error("Error creating project:", error);
      alert(`Error: ${error.message}. Please check console.`);
    }
  };

  const allContacts = [
    ...availableContacts,
    ...addedNewMembers,
  ];

  // Fetch tasks for the project
  const fetchTasks = async (projectId) => {
  try {
    // Note the corrected URL path to match your backend @router.get
    const response = await fetch(`/api/task/projects/${projectId}/tasks`, {
      credentials: 'include'
    });

    if (!response.ok) throw new Error("Failed to fetch tasks");

    const data = await response.json();
    // Ensure data is always an array to prevent .map() crashes
    setProjectTasks(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error("Task fetch error:", err);
    setProjectTasks([]); // Fallback to empty list
  }
};

    // Create a new task
    const handleCreateTask = async () => {
      if (!selectedProject?.id || !newTask.title) return;

      const payload = {
        project_id: selectedProject.id, // Backend still needs this to check membership
        title: newTask.title,
        description: newTask.description || null,
        priority: newTask.priority,
        assignee_id: newTask.assignee_id ? parseInt(newTask.assignee_id) : null,
        // Ensure date is sent in a format FastAPI's datetime can parse
        due_date: newTask.due_date ? new Date(newTask.due_date).toISOString() : null
      };

      const response = await fetch('/api/task/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      });

      if (response.ok) {
        // Clear state after success
        setNewTask({ title: '', description: '', priority: 'medium', assignee_id: '', due_date: '' });
        fetchTasks(selectedProject.id);
        setIsTaskDialogOpen(false);
      }
    };
  const handleDeleteTask = async (taskId: number) => {
      if (!window.confirm("Are you sure you want to delete this task?")) return;

      try {
        const response = await fetch(`/api/task/${taskId}`, {
          method: 'DELETE',
          credentials: 'include'
        });

        if (response.ok) {
          // Refresh the list
          setProjectTasks(prev => prev.filter((t: any) => t.task_id !== taskId));
        } else {
          alert("Failed to delete task");
        }
      } catch (err) {
        console.error("Delete error:", err);
      }
  };

  const handleToggleTaskStatus = async (task: any) => {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';

      try {
        const response = await fetch(`/api/task/${task.task_id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...task,
            status: newStatus
          }),
          credentials: 'include'
        });

        if (response.ok) {
          // Refresh local state to show the checkmark immediately
          setProjectTasks(prev => prev.map((t: any) =>
            t.task_id === task.task_id ? { ...t, status: newStatus } : t
          ));
        }
      } catch (err) {
        console.error("Update error:", err);
      }
    };
  const handleDeleteProject = async (projectId) => {
    if (!confirm("Are you sure you want to delete this project? This action cannot be undone.")) return;

    try {
      const response = await fetch(`/api/project/${projectId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (response.ok) {
        setIsDialogOpen(false);
        fetchProjects(); // Refresh your project list
      }
    } catch (error) {
      console.error("Failed to delete project", error);
    }
  };

  const handleLeaveProject = async (projectId) => {
    if (!confirm("Are you sure you want to leave this project?")) return;

    try {
      const response = await fetch(`/api/project/${projectId}/leave`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (response.ok) {
        setIsDialogOpen(false);
        fetchProjects(); // Refresh your project list
      }
    } catch (error) {
      console.error("Failed to leave project", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2>Projects</h2>
          <p className="text-gray-600 mt-1">
            Manage and track all your projects
          </p>
        </div>
        <Button
          className="bg-blue-600 hover:bg-blue-700"
          onClick={() => setIsNewProjectDialogOpen(true)}
        >
          <span className="mr-2">+</span>
          New Project
        </Button>
      </div>

      {/* Owned Projects */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Crown className="w-5 h-5 text-amber-600" />
          <h3>My Projects</h3>
          <Badge variant="secondary">
            {ownedProjects.length}
          </Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ownedProjects.map((project) => (
            <Card
              key={project.id}
              className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handleProjectClick(project)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-gray-900">
                      {project.name}
                    </h4>
                    <Crown className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-2">
                    {project.description}
                  </p>
                </div>
                <Badge
                  className={getStatusColor(project.status)}
                  variant="outline"
                >
                  {project.status}
                </Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-600">
                      Progress
                    </span>
                    <span className="text-gray-900">
                      {project.progress}%
                    </span>
                  </div>
                  <Progress
                    value={project.progress}
                    className="h-2"
                  />
                </div>

                {/* Deadline Display (Restored) */}
                <div className="flex items-center justify-between text-sm mb-4">
                  <div className="flex items-center gap-1 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>{project.deadline}</span>
                  </div>
                </div>

                {/* --- ATTACHMENT ICON --- */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gray-600" />
                    <span className="text-gray-600 text-sm">Attachments</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => handleOpenChat(project, e)}
                      className="h-8 px-2 hover:bg-purple-50"
                      title="Team chat"
                    >
                      <MessageSquare className="w-4 h-4 text-purple-600" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => handleOpenChatbot(project, e)}
                      className="h-8 px-2 hover:bg-blue-50"
                      title="Ask AI about this project"
                    >
                      <Bot className="w-4 h-4 text-blue-600" />
                    </Button>
                  </div>
                </div>

                {project.members && (
                  <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                    <Users className="w-4 h-4 text-gray-600" />
                    <div className="flex -space-x-2">
                      {project.members
                        .slice(0, 3)
                        .map((member) => (
                          <Avatar
                            key={member.id}
                            className="w-8 h-8 border-2 border-white"
                          >
                            <AvatarFallback
                              className={`text-white text-xs ${member.color}`}
                            >
                              {member.initials}
                            </AvatarFallback>
                          </Avatar>
                        ))}
                    </div>
                    {project.members.length > 3 && (
                      <span className="text-gray-600 text-sm">
                        +{project.members.length - 3} more
                      </span>
                    )}
                  </div>
                )}

                {project.attachments.length > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-600 text-sm">
                        {project.attachments.length} attachment
                        {project.attachments.length !== 1
                          ? "s"
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) =>
                          handleOpenChat(project, e)
                        }
                        className="h-8 px-2 hover:bg-purple-50"
                        title="Team chat"
                      >
                        <MessageSquare className="w-4 h-4 text-purple-600" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) =>
                          handleOpenChatbot(project, e)
                        }
                        className="h-8 px-2 hover:bg-blue-50"
                        title="Ask AI about this project"
                      >
                        <Bot className="w-4 h-4 text-blue-600" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Joined Projects */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-blue-600" />
          <h3>Joined Projects</h3>
          <Badge variant="secondary">
            {joinedProjects.length}
          </Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {joinedProjects.map((project) => (
            <Card
              key={project.id}
              className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handleProjectClick(project)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-gray-900">
                      {project.name}
                    </h4>
                    <Lock className="w-4 h-4 text-gray-400" />
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-2">
                    {project.description}
                  </p>
                </div>
                <Badge
                  className={getStatusColor(project.status)}
                  variant="outline"
                >
                  {project.status}
                </Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-600">
                      Progress
                    </span>
                    <span className="text-gray-900">
                      {project.progress}%
                    </span>
                  </div>
                  <Progress
                    value={project.progress}
                    className="h-2"
                  />
                </div>

                {/* Deadline Display (Restored) */}
                <div className="flex items-center justify-between text-sm mb-4">
                  <div className="flex items-center gap-1 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>{project.deadline}</span>
                  </div>
                </div>

                {/* --- ATTACHMENT ICON --- */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gray-600" />
                    <span className="text-gray-600 text-sm">Attachments</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => handleOpenChat(project, e)}
                      className="h-8 px-2 hover:bg-purple-50"
                      title="Team chat"
                    >
                      <MessageSquare className="w-4 h-4 text-purple-600" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => handleOpenChatbot(project, e)}
                      className="h-8 px-2 hover:bg-blue-50"
                      title="Ask AI about this project"
                    >
                      <Bot className="w-4 h-4 text-blue-600" />
                    </Button>
                  </div>
                </div>

                {project.attachments.length > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-600 text-sm">
                        {project.attachments.length} attachment
                        {project.attachments.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => handleOpenChat(project, e)}
                        className="h-8 px-2 hover:bg-purple-50"
                        title="Team chat"
                      >
                        <MessageSquare className="w-4 h-4 text-purple-600" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => handleOpenChatbot(project, e)}
                        className="h-8 px-2 hover:bg-blue-50"
                        title="Ask AI about this project"
                      >
                        <Bot className="w-4 h-4 text-blue-600" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Project Detail Dialog */}
      <Dialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      >
        <DialogContent
          className="max-w-2xl max-h-[80vh] overflow-y-auto"
          aria-describedby="project-description"
        >
          {selectedProject && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selectedProject.name}
                  {selectedProject.role === "owner" ? (
                    <Crown className="w-5 h-5 text-amber-600" />
                  ) : (
                    <Lock className="w-5 h-5 text-gray-400" />
                  )}
                </DialogTitle>
                <DialogDescription id="project-description">
                  View detailed information about this project
                  including progress, members, and attachments
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 mt-4">
                <div>
                  <p className="text-gray-600">
                    {selectedProject.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-600 text-sm mb-1">
                      Status
                    </p>
                    <Badge
                      className={getStatusColor(
                        selectedProject.status,
                      )}
                      variant="outline"
                    >
                      {selectedProject.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm mb-1">
                      Deadline
                    </p>
                    <p className="text-gray-900">
                      {selectedProject.deadline}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm mb-1">
                      Progress
                    </p>
                    <p className="text-gray-900">
                      {selectedProject.progress ?? 0}%
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm mb-1">
                      Tasks
                    </p>
                    <p className="text-gray-900">
                      {selectedProject.tasks.completed} /{" "}
                      {selectedProject.tasks.total}
                    </p>
                  </div>
                </div>

                <div>
                  <Progress
                    value={selectedProject.progress}
                    className="h-3"
                  />
                </div>

                {/* --- NEW TASK SECTION (INSERT THIS HERE) --- */}
                <div className="border-t border-gray-200 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    <h4 className="font-semibold text-gray-900">Project Tasks</h4>
                    <Badge variant="secondary">{projectTasks.length}</Badge>
                  </div>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevents dialog conflicts
                      setIsTaskDialogOpen(true);
                    }}
                    className="bg-green-600 hover:bg-green-700 h-8 gap-1 text-black"
                  >
                    + New Task
                  </Button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {projectTasks.map((task: any) => (
                    <div key={task.task_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                      <div className="flex items-center gap-3">
                        {/* ADD THIS CHECKBOX FOR UPDATING */}
                        <Checkbox
                          checked={task.status === 'completed'}
                          onCheckedChange={() => handleToggleTaskStatus(task)}
                        />
                        <div>
                          <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          <Badge variant="outline" className="text-[10px] uppercase">{task.priority}</Badge>
                        </div>
                      </div>

                      {/* ADD THIS BUTTON FOR DELETING */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteTask(task.task_id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

                {selectedProject.members && selectedProject.members.length > 0 ? (
                  <div>
                    <h4 className="mb-4">Team Members</h4>
                    <div className="space-y-3">
                      {selectedProject.members.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg"
                        >
                          <Avatar className="w-12 h-12">
                            <AvatarFallback
                              className={`text-white ${member.color}`}
                            >
                              {member.initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-gray-900">
                              {member.name}
                            </p>
                            <p className="text-gray-600 text-sm">
                              {member.role}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-gray-900">
                              {member.completed_tasks}/
                              {member.total_assigned_tasks}
                            </p>
                            <p className="text-gray-600 text-sm">
                              tasks done
                            </p>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-400" />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users className="w-5 h-5" />
                      <p>
                        No team members in this project yet
                      </p>
                    </div>
                  </div>
                )}

                {/* Create Task Dialog */}
                <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Add New Task</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      {/* Title */}
                      <div className="grid gap-2">
                        <Label>Task Title</Label>
                        <Input
                          placeholder="What needs to be done?"
                          value={newTask.title}
                          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                        />
                      </div>

                      {/* Description */}
                      <div className="grid gap-2">
                        <Label>Description</Label>
                        <Textarea
                          placeholder="Add more details..."
                          value={newTask.description}
                          onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        {/* Priority */}
                        <div className="grid gap-2">
                          <Label>Priority</Label>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={newTask.priority}
                            onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </div>

                        {/* Due Date */}
                        <div className="grid gap-2">
                          <Label>Due Date</Label>
                          <Input
                            type="date"
                            value={newTask.due_date}
                            onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Assignee */}
                      <div className="grid gap-2">
                        <Label>Assign To</Label>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          value={newTask.assignee_id}
                          onChange={(e) => setNewTask({ ...newTask, assignee_id: e.target.value })}
                        >
                          <option value="">Select a member</option>
                          {selectedProject?.members?.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button onClick={handleCreateTask}>Save Task</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Attachments Upload Section */}
                <div className="border-t border-gray-200 pt-6">
                  <h4 className="mb-4">Upload Attachment</h4>
                  <div className="flex gap-3 items-end">
                    <div className="flex-1">
                      <div>
                        <input
                          type="file"
                          id="attachment-file"
                          onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                        <label htmlFor="attachment-file">
                          <Button
                            variant="outline"
                            className="cursor-pointer"
                            asChild
                          >
                            <span>Choose File</span>
                          </Button>
                        </label>
                      </div>
                      {attachmentFile && (
                        <p className="text-sm text-gray-600 mt-2">
                          Selected: <span className="font-semibold">{attachmentFile.name}</span>
                        </p>
                      )}
                    </div>
                    <Button
                      onClick={handleUploadAttachment}
                      disabled={!attachmentFile || isUploadingAttachment}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isUploadingAttachment ? 'Uploading...' : 'Upload'}
                    </Button>
                  </div>
                </div>

                {/* Attachments Section */}
                <div className="border-t border-gray-200 pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-5 h-5 text-gray-600" />
                      <h4>Attachments</h4>
                      <Badge variant="secondary">
                        {selectedProject.attachments.length}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsDialogOpen(false);
                        handleOpenChatbot(selectedProject, e);
                      }}
                      className="gap-2"
                    >
                      <Bot className="w-4 h-4" />
                      Ask AI
                    </Button>
                  </div>
                  {selectedProject.attachments.length > 0 ? (
                    <div className="space-y-2">
                      {selectedProject.attachments.map(
                        (attachment) => {
                          const FileIcon = getFileIcon(
                            attachment.type,
                          );
                          return (
                            <div
                              key={attachment.id}
                              className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                            >
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <FileIcon className="w-5 h-5 text-blue-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-gray-900 text-sm truncate">
                                  {attachment.name}
                                </p>
                                <p className="text-gray-600 text-xs mt-0.5">
                                  {attachment.size} •{" "}
                                  {attachment.uploadedBy} •{" "}
                                  {attachment.uploadedAt}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    try {
                                      const response = await fetch(`/api/upload/download/${attachment.id}`, {
                                        credentials: 'include'
                                      });
                                      if (response.ok) {
                                        const blob = await response.blob();
                                        const url = window.URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = attachment.name;
                                        document.body.appendChild(a);
                                        a.click();
                                        window.URL.revokeObjectURL(url);
                                        document.body.removeChild(a);
                                      } else {
                                        const error = await response.json();
                                        alert(`Download failed: ${error.detail || 'File not found'}`);
                                      }
                                    } catch (error) {
                                      console.error('Download error:', error);
                                      alert('Failed to download file');
                                    }
                                  }}
                                  title="Download attachment"
                                >
                                  <Download className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (confirm(`Are you sure you want to delete "${attachment.name}"?`)) {
                                      try {
                                        const response = await fetch(`/api/upload/file/${attachment.id}`, {
                                          method: 'DELETE',
                                          credentials: 'include'
                                        });
                                        
                                        if (response.ok) {
                                          // Remove from UI
                                          setSelectedProject(prev => {
                                            if (!prev) return prev;
                                            return {
                                              ...prev,
                                              attachments: prev.attachments.filter(a => a.id !== attachment.id)
                                            };
                                          });
                                          // Refresh project list
                                          fetchProjects();
                                          alert('Attachment deleted successfully');
                                        } else {
                                          const error = await response.json();
                                          alert(`Failed to delete: ${error.detail || 'Unknown error'}`);
                                        }
                                      } catch (error) {
                                        console.error('Delete error:', error);
                                        alert('Failed to delete attachment');
                                      }
                                    }
                                  }}
                                  title="Delete attachment"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          );
                        },
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-sm">No attachments yet</p>
                  )}
                </div>
              </div>
              <DialogFooter className="mt-8 pt-6 border-t border-gray-200 flex sm:justify-between items-center">
                <div className="text-xs text-gray-500">
                  {selectedProject.role === "owner"
                    ? "You are the project owner"
                    : "You are a team member"}
                </div>

                {selectedProject.role === "owner" ? (
                  <Button
                    variant="destructive"
                    className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border-red-200"
                    onClick={() => handleDeleteProject(selectedProject.id)}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Project
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => handleLeaveProject(selectedProject.id)}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Leave Project
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* New Project Dialog */}
      <Dialog
        open={isNewProjectDialogOpen}
        onOpenChange={setIsNewProjectDialogOpen}
      >
        <DialogContent
          className="max-w-2xl max-h-[90vh] overflow-y-auto"
          aria-describedby="new-project-description"
        >
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription id="new-project-description">
              Fill in the details below to create a new project
              and invite team members
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Project Name */}
            <div>
              <Label htmlFor="project-name">
                Project Name *
              </Label>
              <Input
                id="project-name"
                placeholder="Enter project name"
                value={newProjectName}
                onChange={(e) =>
                  setNewProjectName(e.target.value)
                }
                className="mt-2"
              />
            </div>

            {/* Project Description */}
            <div>
              <Label htmlFor="project-description">
                Description *
              </Label>
              <Textarea
                id="project-description"
                placeholder="Describe your project goals and objectives"
                value={newProjectDescription}
                onChange={(e) =>
                  setNewProjectDescription(e.target.value)
                }
                className="mt-2"
                rows={4}
              />
            </div>

            {/* Deadline */}
            <div>
              <Label htmlFor="project-deadline">
                Deadline *
              </Label>
              <Input
                id="project-deadline"
                type="date"
                value={newProjectDeadline}
                onChange={(e) =>
                  setNewProjectDeadline(e.target.value)
                }
                className="mt-2"
              />
            </div>

            {/* Team Members */}
            <div>
              <Label className="mb-3 block">Team Members</Label>

              {/* Existing Contacts */}
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-3">
                  Select from contacts:
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {availableContacts.map((contact) => (
                    <div
                      key={contact.id}
                      // ADDED 'cursor-pointer' class for visual feedback
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                      // 🛑 CRITICAL FIX: Add the onClick handler to the entire row 🛑
                      onClick={() => handleToggleContact(contact.id)}
                    >
                      <Checkbox
                        id={`contact-${contact.id}`}
                        checked={selectedContacts.includes(
                          contact.id,
                        )}
                        onCheckedChange={() =>
                          handleToggleContact(contact.id)
                        }
                      />
                      <Avatar className="w-8 h-8">
                        <AvatarFallback
                          className={`text-white text-xs ${contact.color}`}
                        >
                          {contact.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          {contact.name}
                        </p>
                        <p className="text-xs text-gray-600">
                          {contact.email}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add New Member */}
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  Or add new member by email:
                </p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="colleague@example.com"
                      value={newMemberEmail}
                      onChange={(e) =>
                        setNewMemberEmail(e.target.value)
                      }
                      onKeyPress={(e) =>
                        e.key === "Enter" &&
                        handleAddNewMember()
                      }
                      className="pl-10"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddNewMember}
                    disabled={!newMemberEmail}
                  >
                    <UserPlus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Added New Members */}
              {addedNewMembers.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-gray-600">
                    Newly added members:
                  </p>
                  {addedNewMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-3 p-2 bg-blue-50 rounded-lg border border-blue-200"
                    >
                      <Avatar className="w-8 h-8">
                        <AvatarFallback
                          className={`text-white text-xs ${member.color}`}
                        >
                          {member.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          {member.name}
                        </p>
                        <p className="text-xs text-gray-600">
                          {member.email}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleRemoveNewMember(member.id)
                        }
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Selected Members Summary */}
              {selectedContacts.length > 0 && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    {selectedContacts.length} member
                    {selectedContacts.length !== 1
                      ? "s"
                      : ""}{" "}
                    selected
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsNewProjectDialogOpen(false);
                setNewProjectName("");
                setNewProjectDescription("");
                setNewProjectDeadline("");
                setSelectedContacts([]);
                setAddedNewMembers([]);
                setNewMemberEmail("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateProject}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={
                !newProjectName ||
                !newProjectDescription ||
                !newProjectDeadline
              }
            >
              Create Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Chatbot Dialog */}
      {isChatbotOpen && chatbotProject && (
        <Dialog
          open={isChatbotOpen}
          onOpenChange={setIsChatbotOpen}
        >
          <DialogContent
            className="max-w-5xl p-0 gap-0 [&>button]:hidden"
            aria-describedby="chatbot-description"
          >
            <DialogTitle className="sr-only">
              Project AI Assistant for {chatbotProject.name}
            </DialogTitle>
            <DialogDescription
              id="chatbot-description"
              className="sr-only"
            >
              AI-powered chatbot to help you understand the
              project through document analysis and summaries
            </DialogDescription>
            <Chatbot
              projectName={chatbotProject.name}
              projectDescription={chatbotProject.description}
              tasks={chatbotProject.tasks || []}
              members={chatbotProject.members || []}
              projectId={chatbotProject.id}
              attachments={chatbotProject.attachments}
              onClose={() => setIsChatbotOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Team Chat Dialog */}
      {isChatOpen && chatProject && (
        <Dialog open={isChatOpen} onOpenChange={setIsChatOpen}>
          <DialogContent
            className="max-w-6xl p-0 gap-0 [&>button]:hidden"
            aria-describedby="chat-description"
          >
            <DialogTitle className="sr-only">
              Team Chat for {chatProject.name}
            </DialogTitle>
            <DialogDescription
              id="chat-description"
              className="sr-only"
            >
              Collaborate and communicate with your team members
              in real-time
            </DialogDescription>
            <Chat
              projectId={chatProject.id}
              projectName={chatProject.name}
              members={chatProject.members || []}
              currentUserId={currentUserId || ""}
              onClose={() => setIsChatOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}