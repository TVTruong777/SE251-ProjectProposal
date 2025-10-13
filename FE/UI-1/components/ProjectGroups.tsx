import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import {
  Plus,
  Search,
  Users,
  Bell,
  Settings,
  LogOut,
  Palette,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface ProjectGroup {
  id: string;
  name: string;
  description: string;
  color: string;
  members: number;
  avatar?: string;
}

interface ProjectGroupsProps {
  onSelectGroup: (groupId: string) => void;
}

const themeColors = [
  { name: "Ocean", value: "#5B8DEF" },
  { name: "Purple", value: "#B389FF" },
  { name: "Mint", value: "#00FFC6" },
  { name: "Coral", value: "#FF6B9D" },
  { name: "Amber", value: "#FFB547" },
  { name: "Emerald", value: "#10B981" },
];

export function ProjectGroups({ onSelectGroup }: ProjectGroupsProps) {
  const [groups, setGroups] = useState<ProjectGroup[]>([
    {
      id: "1",
      name: "Website Redesign",
      description: "Redesign company website",
      color: "#5B8DEF",
      members: 5,
    },
    {
      id: "2",
      name: "Mobile App Launch",
      description: "Launch new mobile app",
      color: "#B389FF",
      members: 8,
    },
    {
      id: "3",
      name: "Marketing Campaign",
      description: "Q1 2025 Marketing Campaign",
      color: "#00FFC6",
      members: 4,
    },
  ]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGroup, setNewGroup] = useState({
    name: "",
    description: "",
    color: themeColors[0].value,
    members: "",
  });

  const handleCreateGroup = () => {
    if (newGroup.name) {
      const group: ProjectGroup = {
        id: Date.now().toString(),
        name: newGroup.name,
        description: newGroup.description,
        color: newGroup.color,
        members: 1,
      };
      setGroups([...groups, group]);
      setIsCreateOpen(false);
      setNewGroup({
        name: "",
        description: "",
        color: themeColors[0].value,
        members: "",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white border-b border-border/50 sticky top-0 z-50 backdrop-blur-sm bg-white/80"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xl"
              style={{
                background: "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
              }}
            >
              N
            </div>
            <span className="text-xl">ProjectName</span>
          </div>

          <div className="flex-1 max-w-md mx-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                className="pl-10 bg-background border-border/50"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full hover:bg-accent/20"
            >
              <Bell className="w-5 h-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full">
                  <Avatar className="w-10 h-10 border-2 border-primary/20">
                    <AvatarImage src="" />
                    <AvatarFallback className="bg-gradient-to-br from-primary to-purple-500 text-white">
                      NV
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem>
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <h1>Your projects</h1>
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="group"
              style={{
                background: "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
              }}
            >
              <Plus className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-300" />
              Create new project
            </Button>
          </div>
          <p className="text-muted-foreground">
            Manage and track all your projects
          </p>
        </motion.div>

        {/* Project Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {groups.map((group, index) => (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                onClick={() => onSelectGroup(group.id)}
                className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-border/50 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
                    style={{ backgroundColor: group.color + "20" }}
                  >
                    <div
                      className="w-6 h-6 rounded-lg"
                      style={{ backgroundColor: group.color }}
                    />
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-accent/10 text-accent-foreground border-0"
                  >
                    <Users className="w-3 h-3 mr-1" />
                    {group.members}
                  </Badge>
                </div>

                <h3 className="mb-2 group-hover:text-primary transition-colors">
                  {group.name}
                </h3>
                <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                  {group.description}
                </p>

                {/* Member avatars */}
                <div className="flex -space-x-2">
                  {[...Array(Math.min(group.members, 4))].map((_, i) => (
                    <Avatar
                      key={i}
                      className="w-8 h-8 border-2 border-white ring-1 ring-border/50"
                    >
                      <AvatarFallback
                        style={{
                          backgroundColor: group.color + "40",
                          color: group.color,
                        }}
                      >
                        {String.fromCharCode(65 + i)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {group.members > 4 && (
                    <div
                      className="w-8 h-8 rounded-full border-2 border-white ring-1 ring-border/50 flex items-center justify-center bg-muted text-xs"
                    >
                      +{group.members - 4}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Floating Action Button (mobile) */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5, type: "spring" }}
        onClick={() => setIsCreateOpen(true)}
        className="md:hidden fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center z-40"
        style={{
          background: "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
        }}
      >
        <Plus className="w-6 h-6 text-white" />
      </motion.button>

      {/* Create Project Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create new project</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input
                id="project-name"
                placeholder="Enter project name..."
                value={newGroup.name}
                onChange={(e) =>
                  setNewGroup({ ...newGroup, name: e.target.value })
                }
                className="bg-input-background"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="project-description">Description</Label>
              <Textarea
                id="project-description"
                placeholder="Brief description of the project..."
                value={newGroup.description}
                onChange={(e) =>
                  setNewGroup({ ...newGroup, description: e.target.value })
                }
                className="bg-input-background resize-none"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>
                <Palette className="w-4 h-4 inline mr-2" />
                Choose theme color
              </Label>
              <div className="grid grid-cols-6 gap-2">
                {themeColors.map((color) => (
                  <button
                    key={color.value}
                    onClick={() =>
                      setNewGroup({ ...newGroup, color: color.value })
                    }
                    className={`w-full aspect-square rounded-xl transition-all duration-200 ${
                      newGroup.color === color.value
                        ? "ring-2 ring-offset-2 ring-primary scale-110"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="project-members">Invite members (email)</Label>
              <Input
                id="project-members"
                placeholder="email@example.com, email2@example.com"
                value={newGroup.members}
                onChange={(e) =>
                  setNewGroup({ ...newGroup, members: e.target.value })
                }
                className="bg-input-background"
              />
              <p className="text-xs text-muted-foreground">
                Enter emails separated by commas
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateGroup}
                className="flex-1"
                style={{
                  background:
                    "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
                }}
              >
                Create project
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
