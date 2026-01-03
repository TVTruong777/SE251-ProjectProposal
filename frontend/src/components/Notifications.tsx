import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ScrollArea } from "./ui/scroll-area";
import {
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquare,
  UserPlus,
  AlertCircle,
  Trash2,
  CheckCheck,
  RefreshCw,
} from "lucide-react";
import axios from "axios";

interface Notification {
  notification_id: number;
  user_id: number;
  type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
  related_project_id: number | null;
  related_task_id: number | null;
}

interface NotificationsProps {
  onNavigate?: (tab: string) => void;
  onUnreadCountChange?: (count: number) => void;
}

export default function Notifications({ onNavigate, onUnreadCountChange }: NotificationsProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await axios.get("/api/notification/", {
        params: { 
          limit: 50,
          unread_only: filter === "unread"
        },
        withCredentials: true,
      });
      setNotifications(response.data);
      
      // Update unread count
      const countResponse = await axios.get("/api/notification/unread-count", {
        withCredentials: true,
      });
      onUnreadCountChange?.(countResponse.data.count);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Poll every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [filter]);

  const markAsRead = async (notificationId: number) => {
    try {
      await axios.put(`/api/notification/${notificationId}/read`, {}, {
        withCredentials: true,
      });
      setNotifications((prev) =>
        prev.map((n) =>
          n.notification_id === notificationId
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n
        )
      );
      
      // Update unread count
      const countResponse = await axios.get("/api/notification/unread-count", {
        withCredentials: true,
      });
      onUnreadCountChange?.(countResponse.data.count);
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.put("/api/notification/read-all", {}, {
        withCredentials: true,
      });
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
      );
      onUnreadCountChange?.(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const deleteNotification = async (notificationId: number) => {
    try {
      await axios.delete(`/api/notification/${notificationId}`, {
        withCredentials: true,
      });
      setNotifications((prev) =>
        prev.filter((n) => n.notification_id !== notificationId)
      );
      
      // Update unread count
      const countResponse = await axios.get("/api/notification/unread-count", {
        withCredentials: true,
      });
      onUnreadCountChange?.(countResponse.data.count);
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "new_task":
        return <FileText className="w-5 h-5 text-blue-500" />;
      case "deadline":
        return <Clock className="w-5 h-5 text-orange-500" />;
      case "invitation":
        return <UserPlus className="w-5 h-5 text-green-500" />;
      case "submission":
        return <CheckCircle2 className="w-5 h-5 text-purple-500" />;
      case "comment":
        return <MessageSquare className="w-5 h-5 text-cyan-500" />;
      case "mention":
        return <Bell className="w-5 h-5 text-yellow-500" />;
      case "update":
        return <RefreshCw className="w-5 h-5 text-indigo-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "new_task":
        return "New Task";
      case "deadline":
        return "Deadline";
      case "invitation":
        return "Invitation";
      case "submission":
        return "Submission";
      case "comment":
        return "Comment";
      case "mention":
        return "Mention";
      case "update":
        return "Update";
      default:
        return "Other";
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case "new_task":
        return "bg-blue-100 text-blue-700";
      case "deadline":
        return "bg-orange-100 text-orange-700";
      case "invitation":
        return "bg-green-100 text-green-700";
      case "submission":
        return "bg-purple-100 text-purple-700";
      case "comment":
        return "bg-cyan-100 text-cyan-700";
      case "mention":
        return "bg-yellow-100 text-yellow-700";
      case "update":
        return "bg-indigo-100 text-indigo-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const navigateToNotification = (notification: Notification) => {
    try {
      // Mark read immediately
      markAsRead(notification.notification_id);

      if (notification.related_task_id && notification.related_project_id) {
        localStorage.setItem('navigateTask', JSON.stringify({ projectId: notification.related_project_id, taskId: notification.related_task_id }));
        onNavigate?.('tasks');
        return;
      }

      if (notification.related_project_id) {
        localStorage.setItem('navigateProject', String(notification.related_project_id));
        onNavigate?.('projects');
        return;
      }

      // default: go to notifications tab (no special location)
      onNavigate?.('notifications');
    } catch (e) {
      console.warn('Navigation from notification failed', e);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
          <p className="text-gray-600">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
              : "You're all caught up!"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchNotifications}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllAsRead}>
              <CheckCheck className="w-4 h-4 mr-2" />
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
        >
          All
        </Button>
        <Button
          variant={filter === "unread" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("unread")}
        >
          Unread
          {unreadCount > 0 && (
            <Badge className="ml-2 bg-red-500">{unreadCount}</Badge>
          )}
        </Button>
      </div>

      {/* Notifications List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[600px]">
            {loading && notifications.length === 0 ? (
              <div className="flex items-center justify-center h-40">
                <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                <Bell className="w-12 h-12 mb-2 text-gray-300" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y">
                {notifications.map((notification) => (
                  <div
                    key={notification.notification_id}
                    className={`p-4 hover:bg-gray-50 transition-colors ${
                      !notification.is_read ? "bg-blue-50/50" : ""
                    }`}
                    onClick={() => navigateToNotification(notification)}
                    role="button"
                  >
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className="flex-shrink-0 mt-1">
                        {getNotificationIcon(notification.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-sm font-medium ${
                              !notification.is_read
                                ? "text-gray-900"
                                : "text-gray-700"
                            }`}
                          >
                            {notification.title}
                          </span>
                          <Badge
                            variant="secondary"
                            className={`text-xs ${getTypeBadgeColor(
                              notification.type
                            )}`}
                          >
                            {getTypeLabel(notification.type)}
                          </Badge>
                          {!notification.is_read && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full" />
                          )}
                        </div>
                        {notification.message && (
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {notification.message}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          {formatTime(notification.created_at)}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {!notification.is_read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => { e.stopPropagation(); markAsRead(notification.notification_id); }}
                              title="Mark as read"
                            >
                              <CheckCircle2 className="w-4 h-4 text-gray-400 hover:text-green-500" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); deleteNotification(notification.notification_id); }}
                            title="Delete notification"
                          >
                            <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                          </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
