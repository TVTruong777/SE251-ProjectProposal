import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  ArrowLeft,
  Shield,
  Edit3,
  Eye,
  Check,
  Info,
  Sparkles,
} from "lucide-react";
import { Card } from "./ui/card";
import { Separator } from "./ui/separator";

interface Member {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: "admin" | "editor" | "viewer";
}

interface AssignRolesProps {
  onBack: () => void;
}

const roles = [
  {
    value: "admin",
    label: "Admin",
    icon: Shield,
    color: "#FF6B9D",
    permissions: [
      "Full project management access",
      "Add/remove members",
      "Edit settings",
      "Delete project",
    ],
  },
  {
    value: "editor",
    label: "Editor",
    icon: Edit3,
    color: "#B389FF",
    permissions: [
      "Create and edit tasks",
      "Comment and tag",
      "Upload files",
      "View all content",
    ],
  },
  {
    value: "viewer",
    label: "Viewer",
    icon: Eye,
    color: "#00FFC6",
    permissions: [
      "View project content",
      "Comment on tasks",
      "Download files",
      "Receive notifications",
    ],
  },
];

export function AssignRoles({ onBack }: AssignRolesProps) {
  const [members, setMembers] = useState<Member[]>([
    {
      id: "1",
      name: "John Smith",
      email: "john.smith@example.com",
      role: "admin",
    },
    {
      id: "2",
      name: "Sarah Johnson",
      email: "sarah.johnson@example.com",
      role: "editor",
    },
    {
      id: "3",
      name: "Mike Davis",
      email: "mike.davis@example.com",
      role: "editor",
    },
    {
      id: "4",
      name: "Emily Chen",
      email: "emily.chen@example.com",
      role: "viewer",
    },
    {
      id: "5",
      name: "David Lee",
      email: "david.lee@example.com",
      role: "viewer",
    },
  ]);

  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const handleRoleChange = (memberId: string, newRole: string) => {
    setMembers(
      members.map((m) =>
        m.id === memberId
          ? { ...m, role: newRole as "admin" | "editor" | "viewer" }
          : m
      )
    );
    setHasChanges(true);
  };

  const getRoleData = (roleValue: string) => {
    return roles.find((r) => r.value === roleValue);
  };

  const getRoleCount = (roleValue: string) => {
    return members.filter((m) => m.role === roleValue).length;
  };

  const handleSaveChanges = () => {
    // Simulate save
    setHasChanges(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white border-b border-border/50 sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h2>Website Redesign</h2>
              <p className="text-sm text-muted-foreground">
                Assign member roles
              </p>
            </div>
          </div>

          <AnimatePresence>
            {hasChanges && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <Button
                  onClick={handleSaveChanges}
                  style={{
                    background:
                      "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
                  }}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Save changes
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side - Role cards */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-4"
          >
            <div className="flex items-center gap-2 mb-6">
              <Info className="w-5 h-5 text-primary" />
              <p className="text-muted-foreground">
                Select a role to view detailed permissions or change member roles
              </p>
            </div>

            {/* Role columns */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {roles.map((role, index) => (
                <motion.div
                  key={role.value}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                >
                  <Card
                    className={`p-4 cursor-pointer transition-all duration-300 ${
                      selectedRole === role.value
                        ? "ring-2 shadow-lg"
                        : "hover:shadow-md"
                    }`}
                    style={{
                      borderColor:
                        selectedRole === role.value
                          ? role.color
                          : "transparent",
                    }}
                    onClick={() => setSelectedRole(role.value)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: role.color + "20" }}
                        >
                          <role.icon
                            className="w-5 h-5"
                            style={{ color: role.color }}
                          />
                        </div>
                        <span>{role.label}</span>
                      </div>
                      <Badge
                        variant="secondary"
                        style={{
                          backgroundColor: role.color + "20",
                          color: role.color,
                        }}
                      >
                        {getRoleCount(role.value)}
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      {members
                        .filter((m) => m.role === role.value)
                        .slice(0, 3)
                        .map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center gap-2"
                          >
                            <Avatar className="w-6 h-6">
                              <AvatarFallback
                                className="text-xs"
                                style={{
                                  backgroundColor: role.color + "40",
                                  color: role.color,
                                }}
                              >
                                {member.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground truncate">
                              {member.name}
                            </span>
                          </div>
                        ))}
                      {getRoleCount(role.value) > 3 && (
                        <p className="text-xs text-muted-foreground">
                          +{getRoleCount(role.value) - 3} others
                        </p>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Members list */}
            <Card className="p-6 mt-6">
              <h3 className="mb-4">Member list</h3>
              <div className="space-y-3">
                {members.map((member, index) => {
                  const roleData = getRoleData(member.role);
                  return (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * index }}
                      className="flex items-center justify-between p-4 rounded-xl bg-background hover:bg-accent/10 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <Avatar className="w-12 h-12 border-2 border-white shadow-sm">
                          <AvatarFallback
                            style={{
                              background: `linear-gradient(135deg, ${roleData?.color}40 0%, ${roleData?.color}20 100%)`,
                              color: roleData?.color,
                            }}
                          >
                            {member.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p>{member.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <Select
                        value={member.role}
                        onValueChange={(value) =>
                          handleRoleChange(member.id, value)
                        }
                      >
                        <SelectTrigger className="w-36">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map((role) => (
                            <SelectItem key={role.value} value={role.value}>
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: role.color }}
                                />
                                {role.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </motion.div>
                  );
                })}
              </div>
            </Card>
          </motion.div>

          {/* Right sidebar - Permissions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1"
          >
            <Card className="p-6 sticky top-24">
              {selectedRole ? (
                <>
                  {(() => {
                    const roleData = getRoleData(selectedRole);
                    return (
                      <>
                        <div className="flex items-center gap-3 mb-4">
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center"
                            style={{
                              backgroundColor: roleData?.color + "20",
                            }}
                          >
                            {roleData?.icon && (
                              <roleData.icon
                                className="w-6 h-6"
                                style={{ color: roleData.color }}
                              />
                            )}
                          </div>
                          <div>
                            <h3>{roleData?.label}</h3>
                            <p className="text-sm text-muted-foreground">
                              {getRoleCount(selectedRole)} members
                            </p>
                          </div>
                        </div>

                        <Separator className="my-4" />

                        <div>
                          <p className="text-sm mb-3">Permissions:</p>
                          <ul className="space-y-2">
                            {roleData?.permissions.map((permission, i) => (
                              <motion.li
                                key={i}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.1 * i }}
                                className="flex items-start gap-2 text-sm"
                              >
                                <Check
                                  className="w-4 h-4 mt-0.5 flex-shrink-0"
                                  style={{ color: roleData.color }}
                                />
                                <span>{permission}</span>
                              </motion.li>
                            ))}
                          </ul>
                        </div>
                      </>
                    );
                  })()}
                </>
              ) : (
                <div className="text-center py-8">
                  <div
                    className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                    style={{
                      background:
                        "linear-gradient(135deg, #5B8DEF20 0%, #B389FF20 100%)",
                    }}
                  >
                    <Sparkles className="w-8 h-8 text-primary" />
                  </div>
                  <p className="text-muted-foreground">
                    Select a role to view detailed permissions
                  </p>
                </div>
              )}
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
