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
  UserPlus,
} from "lucide-react";
import React, { useState, useEffect, useCallback } from "react";
import Chatbot from "./Chatbot";
import Chat from "./Chat";

const API_BASE_URL = "http://localhost:8000/api/project";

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
        id: number;
        name: string;
        type: string; // The type from your DB (e.g., 'pdf', 'image')
        size: string; // Or a number of bytes you format later
        uploaded_by_name: string; // Name of the uploader
        uploaded_at: string; // Date/Time string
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
  };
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
            members: defaultMembers,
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
            members: defaultMembers,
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

  // Available contacts for selection
  const availableContacts: Contact[] = [
    {
      id: "c1",
      name: "John Doe",
      email: "john.doe@example.com",
      initials: "JD",
      color: "bg-blue-500",
    },
    {
      id: "c2",
      name: "Sarah Smith",
      email: "sarah.smith@example.com",
      initials: "SS",
      color: "bg-purple-500",
    },
    {
      id: "c3",
      name: "Mike Johnson",
      email: "mike.johnson@example.com",
      initials: "MJ",
      color: "bg-green-500",
    },
    {
      id: "c4",
      name: "Emily Chen",
      email: "emily.chen@example.com",
      initials: "EC",
      color: "bg-orange-500",
    },
    {
      id: "c5",
      name: "David Lee",
      email: "david.lee@example.com",
      initials: "DL",
      color: "bg-indigo-500",
    },
    {
      id: "c6",
      name: "Alex Brown",
      email: "alex.brown@example.com",
      initials: "AB",
      color: "bg-pink-500",
    },
  ];

  const projects: Project[] = [
    {
      id: "1",
      name: "ĐATH - FrontEnd",
      description:
        "Complete overhaul of company website with modern design",
      progress: 68,
      status: "active",
      role: "owner",
      members: [
        {
          id: "1",
          name: "John Doe",
          initials: "JD",
          role: "Designer",
          completed_tasks: 8,
          total_assigned_tasks: 10,
          color: "bg-blue-500",
        },
        {
          id: "2",
          name: "Sarah Smith",
          initials: "SS",
          role: "Developer",
          completed_tasks: 12,
          total_assigned_tasks: 15,
          color: "bg-purple-500",
        },
        {
          id: "3",
          name: "Mike Johnson",
          initials: "MJ",
          role: "Content Writer",
          completed_tasks: 5,
          total_assigned_tasks: 8,
          color: "bg-green-500",
        },
      ],
      tasks: { total: 33, completed: 25 },
      deadline: "2025-12-15",
      attachments: [
        {
          id: "1",
          name: "Design_Mockups_v2.pdf",
          type: "pdf",
          size: "2.4 MB",
          uploadedBy: "John Doe",
          uploadedAt: "2 days ago",
        },
        {
          id: "2",
          name: "Brand_Guidelines.pdf",
          type: "pdf",
          size: "1.8 MB",
          uploadedBy: "Sarah Smith",
          uploadedAt: "5 days ago",
        },
        {
          id: "3",
          name: "Wireframes.fig",
          type: "other",
          size: "3.2 MB",
          uploadedBy: "John Doe",
          uploadedAt: "1 week ago",
        },
      ],
    },
    {
      id: "2",
      name: "BTL Giải Tích 2",
      description: "iOS and Android app interface improvements",
      progress: 45,
      status: "active",
      role: "member",
      tasks: { total: 28, completed: 13 },
      deadline: "2025-11-30",
      attachments: [
        {
          id: "4",
          name: "App_Screenshots.zip",
          type: "other",
          size: "5.6 MB",
          uploadedBy: "Sarah Johnson",
          uploadedAt: "1 day ago",
        },
        {
          id: "5",
          name: "UI_Spec_Document.docx",
          type: "doc",
          size: "890 KB",
          uploadedBy: "Sarah Johnson",
          uploadedAt: "3 days ago",
        },
      ],
    },
    {
      id: "3",
      name: "Kế hoạch đi dã ngoại",
      description: "OISP Camp tại Bảo Lộc",
      progress: 82,
      status: "active",
      role: "owner",
      members: [
        {
          id: "4",
          name: "Emily Chen",
          initials: "EC",
          role: "Backend Dev",
          completed_tasks: 15,
          total_assigned_tasks: 18,
          color: "bg-orange-500",
        },
        {
          id: "5",
          name: "David Lee",
          initials: "DL",
          role: "DevOps",
          completed_tasks: 10,
          total_assigned_tasks: 12,
          color: "bg-indigo-500",
        },
      ],
      tasks: { total: 30, completed: 25 },
      deadline: "2025-11-20",
      attachments: [
        {
          id: "6",
          name: "API_Documentation.pdf",
          type: "pdf",
          size: "1.2 MB",
          uploadedBy: "Emily Chen",
          uploadedAt: "4 hours ago",
        },
        {
          id: "7",
          name: "Database_Schema.xlsx",
          type: "spreadsheet",
          size: "450 KB",
          uploadedBy: "David Lee",
          uploadedAt: "2 days ago",
        },
        {
          id: "8",
          name: "Postman_Collection.json",
          type: "other",
          size: "125 KB",
          uploadedBy: "Emily Chen",
          uploadedAt: "1 week ago",
        },
      ],
    },
    {
      id: "4",
      name: "BachKhoa Hackathon",
      description: "Programming contest for HCMUT student",
      progress: 30,
      status: "active",
      role: "member",
      tasks: { total: 20, completed: 6 },
      deadline: "2025-12-31",
      attachments: [
        {
          id: "9",
          name: "Campaign_Strategy.pptx",
          type: "other",
          size: "4.1 MB",
          uploadedBy: "Mike Chen",
          uploadedAt: "3 days ago",
        },
        {
          id: "10",
          name: "Budget_Breakdown.xlsx",
          type: "spreadsheet",
          size: "680 KB",
          uploadedBy: "Mike Chen",
          uploadedAt: "1 week ago",
        },
      ],
    },
    {
      id: "6",
      name: "Data Migration",
      description: "Migrate legacy data to new system",
      progress: 55,
      status: "active",
      role: "member",
      tasks: { total: 15, completed: 8 },
      deadline: "2025-11-15",
      attachments: [
        {
          id: "13",
          name: "Migration_Plan.docx",
          type: "doc",
          size: "1.5 MB",
          uploadedBy: "Alex Brown",
          uploadedAt: "4 days ago",
        },
      ],
    },
  ];

  const handleProjectClick = async (project: DisplayProject) => {
    setIsLoading(true);
    setError(null);
    try {
        const detailResponse = await fetch(
            `${API_BASE_URL}/get_project_detail/${project.id}`,{
              method: "GET",
              credentials: "include"
            }
        );

        if (!detailResponse.ok) {
            const errorBody = await detailResponse.json();
            throw new Error(errorBody.detail || "Failed to fetch project details.");
        }

        const data: ProjectDetailsResponse = await detailResponse.json();

        // 4. Transform the API detail response into the unified client Project interface
        const fullProject: Project = {
            id: String(data.summary.id),
            name: data.summary.name,
            description: data.summary.description,
            // 🚨 FIX 1: Ensure progress defaults to 0 if the API returns null/undefined
            progress: data.summary.progress_percent || 0,
            status: data.summary.status,
            role: project.role,
            deadline: data.summary.deadline,

            // Map the nested data
            tasks: {
                total: data.task_summary.total_tasks || 0, // Also good to default tasks
                completed: data.task_summary.completed_tasks || 0,
            },
            members: data.team_progress.map(m => ({
                id: String(m.user_id),
                name: m.full_name,
                initials: m.full_name.split(' ').map(n => n[0]).join('').toUpperCase(), // Create initials
                role: m.role,
                completed_tasks: m.completed_tasks || 0,
                total_assigned_tasks: m.total_assigned_tasks || 0,
                color: "bg-gray-500", // You'll need a logic to assign colors
            })),
            attachments: data.attachments.map(a => ({
                id: String(a.id),
                name: a.name,
                type: a.type as Attachment['type'], // Type casting
                size: a.size,
                uploadedBy: a.uploaded_by_name,
                uploadedAt: a.uploaded_at,
            })),
        };

        setSelectedProject(fullProject);
        setIsDialogOpen(true);

    } catch (err) {
        setError(`Error fetching details: ${(err as Error).message}`);
        console.error(err);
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

  const handleOpenChatbot = (
    project: Project,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    setChatbotProject(project);
    setIsChatbotOpen(true);
  };

  const handleOpenChat = (
    project: Project,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    setChatProject(project);
    setIsChatOpen(true);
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

  const handleCreateProject = () => {
    if (
      !newProjectName ||
      !newProjectDescription ||
      !newProjectDeadline
    ) {
      alert("Please fill in all required fields");
      return;
    }

    // Here you would typically send this to your backend
    console.log("Creating new project:", {
      name: newProjectName,
      description: newProjectDescription,
      deadline: newProjectDeadline,
      members: [...selectedContacts],
    });

    // Reset form
    setNewProjectName("");
    setNewProjectDescription("");
    setNewProjectDeadline("");
    setSelectedContacts([]);
    setAddedNewMembers([]);
    setIsNewProjectDialogOpen(false);

    alert(
      "Project created successfully! (This is a mock - in production, the project would be saved)",
    );
  };

  const allContacts = [
    ...availableContacts,
    ...addedNewMembers,
  ];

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

                {/* --- ATTACHMENT COUNT & ICONS (Restored) --- */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gray-600" />
                    <span className="text-gray-600 text-sm">
                      {/* Using optional chaining and nullish coalescing for safety */}
                      {project.attachments?.length || 0} attachment
                      {(project.attachments?.length || 0) !== 1 ? "s" : ""}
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

                {/* --- ATTACHMENT COUNT & ICONS (Restored) --- */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gray-600" />
                    <span className="text-gray-600 text-sm">
                      {/* Using optional chaining and nullish coalescing for safety */}
                      {project.attachments?.length || 0} attachment
                      {(project.attachments?.length || 0) !== 1 ? "s" : ""}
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

                {selectedProject.role === "owner" &&
                selectedProject.members ? (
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
                      <Lock className="w-5 h-5" />
                      <p>
                        Member details are not available for
                        joined projects
                      </p>
                    </div>
                  </div>
                )}

                {/* Attachments Section */}
                {selectedProject.attachments.length > 0 && (
                  <div>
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
                              <Button
                                size="sm"
                                variant="ghost"
                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Download className="w-4 h-4" />
                              </Button>
                            </div>
                          );
                        },
                      )}
                    </div>
                  </div>
                )}
              </div>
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
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg"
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
              members={
                chatProject.members?.map((m) => ({
                  ...m,
                  online: Math.random() > 0.3,
                })) || [
                  {
                    id: "1",
                    name: "You",
                    initials: "YO",
                    role: "Member",
                    color: "bg-blue-500",
                    online: true,
                  },
                  {
                    id: "2",
                    name: "Project Owner",
                    initials: "PO",
                    role: "Owner",
                    color: "bg-purple-500",
                    online: true,
                  },
                ]
              }
              currentUserId="1"
              onClose={() => setIsChatOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}