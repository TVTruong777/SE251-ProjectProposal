import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Clock,
  AlertCircle,
  Users,
  CheckCircle2,
  X,
} from "lucide-react";
import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface Task {
  id: string;
  title: string;
  project: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  status: "in-progress" | "pending" | "completed";
}

interface Invitation {
  invitation_id: number;
  projectName: string;
  invitedBy: string;
  invitedEmail: string; // Included for completeness, though not displayed
  status: string;
  invited_At: string; // Received as ISO string from backend
  responded_at: string | null;
}

interface InvitationResponsePayload {
    status: 'accepted' | 'declined';
}

const formatTimeAgo = (timestamp: string): string => {
  const date = new Date(timestamp);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  let interval = seconds / 31536000; // Years

  if (interval > 1) {
    return Math.floor(interval) + " years ago";
  }
  interval = seconds / 2592000; // Months
  if (interval > 1) {
    return Math.floor(interval) + " months ago";
  }
  interval = seconds / 86400; // Days
  if (interval > 1) {
    return Math.floor(interval) + " days ago";
  }
  interval = seconds / 3600; // Hours
  if (interval > 1) {
    return Math.floor(interval) + " hours ago";
  }
  interval = seconds / 60; // Minutes
  if (interval > 1) {
    return Math.floor(interval) + " minutes ago";
  }
  return "just now";
};

export default function Dashboard() {
  const upcomingTasks: Task[] = [
    {
      id: "1",
      title: "Review cuối kỳ",
      project: "Final Term",
      dueDate: "2025-11-07",
      priority: "high",
      status: "in-progress",
    },
    {
      id: "2",
      title: "Kế hoạch đi dã ngoại",
      project: "Spring 2026",
      dueDate: "2025-11-08",
      priority: "medium",
      status: "pending",
    },
    {
      id: "3",
      title: "BTL XSTK",
      project: "XSTK",
      dueDate: "2025-11-09",
      priority: "high",
      status: "in-progress",
    },
  ];

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchInvitations = async () => {
    try {
      setIsLoading(true);
      // NOTE: Ensure your API base URL is configured in axios or env variables
      const response = await axios.get<Invitation[]>('/api/invitation/get_my_invitations');
      setInvitations(response.data);
    } catch (error) {
      console.error("Failed to fetch invitations:", error);
      // Implement proper error state handling
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const processInviteResponse = async (id: number, status: 'accepted' | 'declined') => {
    try {
      const payload = { status: status };

      // Call the PUT endpoint with the status
      await axios.put(`/api/invitation/${id}`, payload);

      // On success, update the UI by optimistically removing the invitation
      setInvitations(prev => prev.filter(inv => inv.invitation_id !== id));

    } catch (error) {
      console.error(`Failed to ${status} invitation ${id}:`, error);
      // Important: If the API call fails, you should re-fetch or show an error
    }
  };

  const handleAcceptInvite = (id: number) => {
    processInviteResponse(id, 'accepted');
  };

  const handleDeclineInvite = (id: number) => {
    processInviteResponse(id, 'declined');
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-700 border-red-200";
      case "medium":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "low":
        return "bg-green-100 text-green-700 border-green-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getDaysUntilDue = (dueDate: string) => {
    // This is the original function which is likely not needed now,
    // but kept here for reference if you are using it elsewhere.
    const today = new Date("2025-11-06");
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(
      diffTime / (1000 * 60 * 60 * 24),
    );

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays < 0)
      return `${Math.abs(diffDays)} days overdue`;
    return `In ${diffDays} days`;
  };

  if (isLoading) {
    return <p>Loading invitations...</p>;
  }

  const Card = (props: any) => <div className={props.className}>{props.children}</div>;
  const Badge = (props: any) => <span className={props.className}>{props.children}</span>;
  const Button = (props: any) => <button {...props}>{props.children}</button>;

  return (
    <div className="space-y-6">
      <div>
        <h2>Dashboard</h2>
        <p className="text-gray-600 mt-1">
          Welcome back! Here's what's happening with your
          projects.
        </p>
      </div>

      {/* Project Invitations */}
      {invitations.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-blue-600" />
            <h3>Project Invitations</h3>
            <Badge variant="secondary" className="bg-gray-200 text-gray-800 rounded-full px-2 text-xs">
              {invitations.length}
            </Badge>
          </div>
          <div className="space-y-3">
            {invitations.map((invitation) => (
              <div
                key={invitation.invitation_id}
                className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100"
              >
                <div className="flex-1">
                  {/* PROJECT NAME */}
                  <p className="text-gray-900 font-semibold">
                    {invitation.projectName}
                  </p>
                  {/* INVITER AND TIME AGO */}
                  <p className="text-gray-600 text-sm mt-1">
                    Invited by {invitation.invitedBy} •{" "}
                    {formatTimeAgo(invitation.invited_At)} {/* Using the new utility */}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      handleAcceptInvite(invitation.invitation_id)
                    }
                    className="flex items-center px-3 py-1.5 text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleDeclineInvite(invitation.invitation_id)
                    }
                    className="flex items-center px-3 py-1.5 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Upcoming Tasks */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <Clock className="w-5 h-5 text-purple-600" />
          <h3>Upcoming Tasks</h3>
          <Badge variant="secondary">
            {upcomingTasks.length}
          </Badge>
        </div>
        <div className="space-y-4">
          {upcomingTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <div className="flex-1">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div className="flex-1">
                    <h4 className="text-gray-900">
                      {task.title}
                    </h4>
                    <p className="text-gray-600 text-sm mt-1">
                      {task.project}
                    </p>
                  </div>
                  <Badge
                    className={getPriorityColor(task.priority)}
                    variant="outline"
                  >
                    {task.priority}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1 text-gray-600">
                    <Clock className="w-4 h-4" />
                    <span>{getDaysUntilDue(task.dueDate)}</span>
                  </div>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-600 capitalize">
                    {task.status.replace("-", " ")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">
                Active Projects
              </p>
              <p className="text-gray-900 mt-1">8</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FolderKanban className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">
                Tasks in Progress
              </p>
              <p className="text-gray-900 mt-1">24</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">
                Completed This Week
              </p>
              <p className="text-gray-900 mt-1">12</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function FolderKanban({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
      <path d="M8 10v4" />
      <path d="M12 10v2" />
      <path d="M16 10v6" />
    </svg>
  );
}