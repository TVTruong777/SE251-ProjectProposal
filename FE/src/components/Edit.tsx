import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Switch } from "./ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Separator } from "./ui/separator";
import {
  Crown,
  Users,
  Settings,
  UserPlus,
  Trash2,
  Mail,
} from "lucide-react";
import { useState } from "react";

interface Member {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: "admin" | "editor" | "viewer";
  color: string;
  canEdit: boolean;
  canDelete: boolean;
  canInvite: boolean;
}

interface Project {
  id: string;
  name: string;
  members: Member[];
}

export default function Edit() {
  const [selectedProject, setSelectedProject] = useState<
    string | null
  >("1");
  const [isInviteDialogOpen, setIsInviteDialogOpen] =
    useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<
    "admin" | "editor" | "viewer"
  >("viewer");

  const [projects, setProjects] = useState<Project[]>([
    {
      id: "1",
      name: "BTL Giải Tích 2",
      members: [
        {
          id: "1",
          name: "Nguyễn Thị Bông",
          email: "bongbong@example.com",
          initials: "JD",
          role: "admin",
          color: "bg-blue-500",
          canEdit: true,
          canDelete: true,
          canInvite: true,
        },
        {
          id: "2",
          name: "Bùi Thị Bông",
          email: "bongbongbong@example.com",
          initials: "SS",
          role: "editor",
          color: "bg-purple-500",
          canEdit: true,
          canDelete: false,
          canInvite: false,
        },
        {
          id: "3",
          name: "Phan Thị Bông",
          email: "mike.johnson@example.com",
          initials: "MJ",
          role: "viewer",
          color: "bg-green-500",
          canEdit: false,
          canDelete: false,
          canInvite: false,
        },
      ],
    },
    {
      id: "3",
      name: "BachKhoa Hackathon",
      members: [
        {
          id: "4",
          name: "Emily Chen",
          email: "emily.chen@example.com",
          initials: "EC",
          role: "admin",
          color: "bg-orange-500",
          canEdit: true,
          canDelete: true,
          canInvite: true,
        },
        {
          id: "5",
          name: "David Lee",
          email: "david.lee@example.com",
          initials: "DL",
          role: "editor",
          color: "bg-indigo-500",
          canEdit: true,
          canDelete: false,
          canInvite: false,
        },
      ],
    },
    {
      id: "5",
      name: "Kế hoạch đi dã ngoại",
      members: [
        {
          id: "6",
          name: "Alex Brown",
          email: "alex.brown@example.com",
          initials: "AB",
          role: "admin",
          color: "bg-pink-500",
          canEdit: true,
          canDelete: true,
          canInvite: true,
        },
      ],
    },
  ]);

  const selectedProjectData = projects.find(
    (p) => p.id === selectedProject,
  );

  const updateMemberPermission = (
    projectId: string,
    memberId: string,
    permission: string,
    value: boolean,
  ) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            members: project.members.map((member) => {
              if (member.id === memberId) {
                return { ...member, [permission]: value };
              }
              return member;
            }),
          };
        }
        return project;
      }),
    );
  };

  const updateMemberRole = (
    projectId: string,
    memberId: string,
    newRole: "admin" | "editor" | "viewer",
  ) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            members: project.members.map((member) => {
              if (member.id === memberId) {
                // Set default permissions based on role
                const permissions = {
                  admin: {
                    canEdit: true,
                    canDelete: true,
                    canInvite: true,
                  },
                  editor: {
                    canEdit: true,
                    canDelete: false,
                    canInvite: false,
                  },
                  viewer: {
                    canEdit: false,
                    canDelete: false,
                    canInvite: false,
                  },
                };
                return {
                  ...member,
                  role: newRole,
                  ...permissions[newRole],
                };
              }
              return member;
            }),
          };
        }
        return project;
      }),
    );
  };

  const removeMember = (
    projectId: string,
    memberId: string,
  ) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            members: project.members.filter(
              (member) => member.id !== memberId,
            ),
          };
        }
        return project;
      }),
    );
  };

  const handleInviteMember = () => {
    if (!selectedProject || !inviteEmail) return;

    const newMember: Member = {
      id: Date.now().toString(),
      name: inviteEmail.split("@")[0],
      email: inviteEmail,
      initials: inviteEmail.substring(0, 2).toUpperCase(),
      role: inviteRole,
      color: "bg-gray-500",
      canEdit: inviteRole !== "viewer",
      canDelete: inviteRole === "admin",
      canInvite: inviteRole === "admin",
    };

    setProjects(
      projects.map((project) => {
        if (project.id === selectedProject) {
          return {
            ...project,
            members: [...project.members, newMember],
          };
        }
        return project;
      }),
    );

    setInviteEmail("");
    setInviteRole("viewer");
    setIsInviteDialogOpen(false);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-purple-100 text-purple-700 border-purple-200";
      case "editor":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "viewer":
        return "bg-gray-100 text-gray-700 border-gray-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2>Edit & Permissions</h2>
        <p className="text-gray-600 mt-1">
          Manage project settings and member permissions
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project List */}
        <Card className="p-4 lg:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <Crown className="w-5 h-5 text-amber-600" />
            <h3>My Projects</h3>
          </div>
          <div className="space-y-2">
            {projects.map((project) => (
              <button
                key={project.id}
                onClick={() => setSelectedProject(project.id)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  selectedProject === project.id
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "hover:bg-gray-50 border border-transparent"
                }`}
              >
                <p className="text-gray-900">{project.name}</p>
                <p className="text-gray-600 text-sm mt-1">
                  {project.members.length} members
                </p>
              </button>
            ))}
          </div>
        </Card>

        {/* Project Details & Permissions */}
        {selectedProjectData && (
          <Card className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3>{selectedProjectData.name}</h3>
                <p className="text-gray-600 text-sm mt-1">
                  Manage team members and their permissions
                </p>
              </div>
              <Button
                onClick={() => setIsInviteDialogOpen(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Invite Member
              </Button>
            </div>

            <div className="space-y-4">
              {selectedProjectData.members.map((member) => (
                <Card key={member.id} className="p-4">
                  <div className="flex items-start gap-4">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback
                        className={`text-white ${member.color}`}
                      >
                        {member.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-gray-900">
                            {member.name}
                          </p>
                          <p className="text-gray-600 text-sm truncate">
                            {member.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <Select
                            value={member.role}
                            onValueChange={(
                              value:
                                | "admin"
                                | "editor"
                                | "viewer",
                            ) =>
                              updateMemberRole(
                                selectedProjectData.id,
                                member.id,
                                value,
                              )
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">
                                Admin
                              </SelectItem>
                              <SelectItem value="editor">
                                Editor
                              </SelectItem>
                              <SelectItem value="viewer">
                                Viewer
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              removeMember(
                                selectedProjectData.id,
                                member.id,
                              )
                            }
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-gray-200">
                        <div className="flex flex-col sm:flex-row sm:divide-x divide-gray-200">
                          <div className="flex items-center justify-between px-4 py-3 sm:py-0 sm:flex-1">
                            <Label
                              htmlFor={`edit-${member.id}`}
                              className="text-sm text-gray-600"
                            >
                              Can Edit
                            </Label>
                            <Switch
                              id={`edit-${member.id}`}
                              checked={member.canEdit}
                              onCheckedChange={(checked) =>
                                updateMemberPermission(
                                  selectedProjectData.id,
                                  member.id,
                                  "canEdit",
                                  checked,
                                )
                              }
                            />
                          </div>
                          <Separator className="sm:hidden" />
                          <div className="flex items-center justify-between px-4 py-3 sm:py-0 sm:flex-1">
                            <Label
                              htmlFor={`delete-${member.id}`}
                              className="text-sm text-gray-600"
                            >
                              Can Delete
                            </Label>
                            <Switch
                              id={`delete-${member.id}`}
                              checked={member.canDelete}
                              onCheckedChange={(checked) =>
                                updateMemberPermission(
                                  selectedProjectData.id,
                                  member.id,
                                  "canDelete",
                                  checked,
                                )
                              }
                            />
                          </div>
                          <Separator className="sm:hidden" />
                          <div className="flex items-center justify-between px-4 py-3 sm:py-0 sm:flex-1">
                            <Label
                              htmlFor={`invite-${member.id}`}
                              className="text-sm text-gray-600"
                            >
                              Can Invite
                            </Label>
                            <Switch
                              id={`invite-${member.id}`}
                              checked={member.canInvite}
                              onCheckedChange={(checked) =>
                                updateMemberPermission(
                                  selectedProjectData.id,
                                  member.id,
                                  "canInvite",
                                  checked,
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Invite Member Dialog */}
      <Dialog
        open={isInviteDialogOpen}
        onOpenChange={setIsInviteDialogOpen}
      >
        <DialogContent aria-describedby="invite-description">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription id="invite-description">
              Send an invitation to collaborate on this project
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <div className="relative mt-2">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="colleague@example.com"
                  value={inviteEmail}
                  onChange={(e) =>
                    setInviteEmail(e.target.value)
                  }
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="role">Role</Label>
              <Select
                value={inviteRole}
                onValueChange={(
                  value: "admin" | "editor" | "viewer",
                ) => setInviteRole(value)}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">
                    Admin - Full access
                  </SelectItem>
                  <SelectItem value="editor">
                    Editor - Can edit content
                  </SelectItem>
                  <SelectItem value="viewer">
                    Viewer - Read only
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsInviteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleInviteMember}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Send Invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permission Legend */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-5 h-5 text-gray-600" />
          <h3>Permission Levels</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
            <Badge
              className={getRoleBadgeColor("admin")}
              variant="outline"
            >
              Admin
            </Badge>
            <p className="text-gray-600 text-sm mt-2">
              Full access to edit, delete, and invite members
            </p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <Badge
              className={getRoleBadgeColor("editor")}
              variant="outline"
            >
              Editor
            </Badge>
            <p className="text-gray-600 text-sm mt-2">
              Can edit project content and tasks
            </p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <Badge
              className={getRoleBadgeColor("viewer")}
              variant="outline"
            >
              Viewer
            </Badge>
            <p className="text-gray-600 text-sm mt-2">
              Read-only access to project information
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}