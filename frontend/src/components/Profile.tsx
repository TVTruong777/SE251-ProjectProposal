import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Switch } from "./ui/switch";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  Award,
  TrendingUp,
  CheckCircle2,
  Clock,
  Edit2,
  Save,
  X,
} from "lucide-react";
import {useEffect, useState, useRef} from "react";
import axios from 'axios';

interface User {
  user_id: number;
  email: string,
  full_name: string;
  avatar_url?: string;
  phone?: string;
  location?: string;
  job_title?: string;
  bio?: string;
  join_date?: string;
}

interface ProfileProps {
  onUpdateUser: (user: User) => void;
}

export default function Profile({onUpdateUser }: ProfileProps) {
  const [notifications, setNotifications] = useState({
    email: true,
    taskReminders: true,
    projectUpdates: true,
    weeklyDigest: false,
  });
  const [currentUserData, setCurrentUserData] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- 1. Fetch User Data on Component Mount ---
  useEffect(() => {
    const fetchUserProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/user/me", {
            method: "GET",
            credentials: "include" // <--- Necessary for sending cookies across different ports
        });

        if (!response.ok) {
          // If the cookie is expired or missing, the backend returns 401 Unauthorized
          throw new Error("Session expired or unauthorized. Please log in again.");
        }

        const data: User = await response.json();

        // 2. Set the fetched data as the main state
        setCurrentUserData(data);
        setEditedUser(data); // Also set the editable version

      } catch (err: any) {
        setError(err.message);
        // Clear data if the fetch fails (forces re-login or shows error)
        setCurrentUserData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, []); // Run only once on component mount

  const handleSave = async () => {
    if (!editedUser) return; // Guard clause

    setLoading(true); // Start loading state for the save operation
    setError(null);

    try {
      const response = await fetch("/api/user/me", { // Assuming this is your update endpoint
        method: "PUT", // Use PATCH for partial updates (recommended)
        headers: {
          "Content-Type": "application/json",
        },
        // Send the edited user data in the request body
        body: JSON.stringify(editedUser),
        credentials: "include"
      });

      if (!response.ok) {
        // Handle different error statuses from the backend (e.g., 400 Bad Request, 500 Server Error)
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to save profile with status: ${response.status}`);
      }

      const updatedData: User = await response.json();

      // 1. Update the main state with the data returned from the server
      setCurrentUserData(updatedData);
      setEditedUser(updatedData); // Reset the editable state to the new saved data

      // 2. Optionally call the parent update function if needed
      if (onUpdateUser) onUpdateUser(updatedData);

      setIsEditing(false); // Exit editing mode

    } catch (err: any) {
      console.error("Save Error:", err);
      setError(err.message || "An unknown error occurred while saving.");
      // Do not exit editing mode or reset data on error, so the user can try again
    } finally {
      setLoading(false); // End loading state
    }
  };

  const handleCancel = () => {
    // Reset the edited state back to the currently fetched data
    if (currentUserData) setEditedUser(currentUserData);
      setIsEditing(false);
    };

  const handleRemoveAvatar = async () => {
    try {
      const res = await fetch('/api/user/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ avatar_url: null })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to remove avatar');
      }
      const updated = await res.json();
      setEditedUser(updated as any);
      setCurrentUserData(updated as any);
      if (onUpdateUser) onUpdateUser(updated as any);
      setAvatarPreview(null);
    } catch (e: any) {
      console.error('Remove avatar failed', e);
      alert(e.message || 'Failed to remove avatar');
    }
  };

  // --- Rendering ---
  if (loading) {
    return <div>Loading profile...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  if (!currentUserData) {
    // Should be caught by error, but good for safety
    return <div>No user data found.</div>;
  }

  const stats = [
    {
      label: "Projects Created",
      value: "8",
      icon: Briefcase,
      color: "text-blue-600",
      bg: "bg-blue-100",
    },
    {
      label: "Tasks Completed",
      value: "142",
      icon: CheckCircle2,
      color: "text-green-600",
      bg: "bg-green-100",
    },
    {
      label: "In Progress",
      value: "24",
      icon: Clock,
      color: "text-orange-600",
      bg: "bg-orange-100",
    },
    {
      label: "Team Members",
      value: "18",
      icon: User,
      color: "text-purple-600",
      bg: "bg-purple-100",
    },
  ];

  const recentActivity = [
    {
      action: "Completed task",
      detail: "Review design mockups",
      project: "Website Redesign",
      time: "2 hours ago",
    },
    {
      action: "Created project",
      detail: "Mobile App Redesign",
      project: "",
      time: "1 day ago",
    },
    {
      action: "Invited member",
      detail: "Sarah Johnson to Backend API v2",
      project: "",
      time: "2 days ago",
    },
    {
      action: "Updated task",
      detail: "Database optimization",
      project: "Backend API v2",
      time: "3 days ago",
    },
  ];

  const achievements = [
    {
      title: "Early Bird",
      description: "Complete 5 tasks before 9 AM",
      achieved: true,
    },
    {
      title: "Team Player",
      description: "Collaborate on 10 projects",
      achieved: true,
    },
    {
      title: "Speed Demon",
      description: "Complete 50 tasks in a month",
      achieved: true,
    },
    {
      title: "Project Master",
      description: "Create 10 projects",
      achieved: false,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2>Personal Profile</h2>
          <p className="text-gray-600 mt-1">
            Manage your account settings and preferences
          </p>
        </div>
        {!isEditing ? (
          <Button
            onClick={() => setIsEditing(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleCancel} variant="outline">
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      {/* Profile Header */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="relative">
            <Avatar className="w-24 h-24">
              <img
                src={editedUser.avatar_url || "https://placehold.co/200"}
                alt={editedUser.full_name}
                className="object-cover"
              />
              <AvatarFallback className="text-2xl bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                {editedUser.full_name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            {isEditing && (
              <div className="absolute bottom-0 right-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0] || null;
                    if (!file) return;
                    // client-side validation
                    const ALLOWED = ['image/jpeg','image/png','image/gif','image/webp'];
                    const MAX_MB = 10;
                    if (!ALLOWED.includes(file.type)) {
                      setError('Unsupported image type. Use JPEG, PNG, GIF or WEBP.');
                      return;
                    }
                    if (file.size > MAX_MB * 1024 * 1024) {
                      setError(`Image too large. Max ${MAX_MB}MB.`);
                      return;
                    }

                    setError(null);
                    setAvatarFile(file);
                    setAvatarPreview(URL.createObjectURL(file));

                    // Upload immediately
                    const form = new FormData();
                    form.append('file', file);

                    try {
                      setAvatarUploading(true);
                      const res = await axios.post('/api/upload/file', form, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                        withCredentials: true,
                      });

                      // Server returns file_url
                      const fileUrl = res.data?.file_url || res.data?.file_url || res.data?.file_url || null;
                      if (!fileUrl) {
                        const serverMsg = res.data?.detail || JSON.stringify(res.data);
                        throw new Error(serverMsg || 'Upload did not return file URL');
                      }

                      // Update draft avatar URL and notify parent immediately so header/chat update
                      if (editedUser) {
                        const updatedDraft = { ...editedUser, avatar_url: fileUrl };
                        setEditedUser(updatedDraft);
                        setCurrentUserData(updatedDraft);
                        if (onUpdateUser) onUpdateUser(updatedDraft as any);
                      }
                    } catch (err: any) {
                      console.error('Avatar upload failed', err);
                      const serverMessage = err?.response?.data?.detail || err?.message || 'Avatar upload failed.';
                      setError(serverMessage);
                    } finally {
                      setAvatarUploading(false);
                    }
                  }}
                />

                <button
                  data-slot="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Change avatar"
                  className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors pop"
                >
                  {avatarUploading ? (
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>
                  ) : (
                    <Edit2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  data-slot="button"
                  onClick={async () => {
                    try {
                      // Call backend to clear avatar_url
                      const res = await fetch('/api/user/me', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({ avatar_url: null })
                      });
                      if (!res.ok) {
                        const err = await res.json();
                        throw new Error(err.detail || 'Failed to remove avatar');
                      }
                      const updated = await res.json();
                      setEditedUser(updated as any);
                      setCurrentUserData(updated as any);
                      if (onUpdateUser) onUpdateUser(updated as any);
                      setAvatarPreview(null);
                    } catch (e: any) {
                      console.error('Remove avatar failed', e);
                      alert(e.message || 'Failed to remove avatar');
                    }
                  }}
                  title="Remove avatar"
                  className="w-8 h-8 ml-2 bg-red-600 rounded-full flex items-center justify-center text-white hover:bg-red-700 transition-colors pop"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {avatarPreview && isEditing && (
              <div className="mt-2">
                <p className="text-xs text-gray-500">Preview:</p>
                <img src={avatarPreview} className="w-20 h-20 object-cover rounded-md mt-1" />
              </div>
            )}
            {!isEditing && editedUser?.avatar_url && (
              <div className="mt-2">
                <Button onClick={handleRemoveAvatar} className="bg-red-600 hover:bg-red-700">
                  <X className="w-4 h-4 mr-2" />
                  Remove Avatar
                </Button>
              </div>
            )}
          </div>
          <div className="flex-1">
            {isEditing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="name"
                      value={editedUser.full_name}
                      onChange={(e) =>
                        setEditedUser({
                          ...editedUser,
                          full_name: e.target.value,
                        } as any)
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={editedUser.email}
                      onChange={(e) =>
                        setEditedUser({
                          ...editedUser,
                          email: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                </div>
                {/* Account & Password */}
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-2">Account & Password</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={editedUser?.email || ''}
                        onChange={(e) => setEditedUser({ ...editedUser!, email: e.target.value } as any)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input id="newPassword" type="password" value={newPasswordInput} onChange={(e) => setNewPasswordInput(e.target.value)} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                      <Input id="confirmNewPassword" type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} className="mt-1" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      onClick={async () => {
                        if (!currentPassword || !newPasswordInput) {
                          alert('Please fill current and new password to change.');
                          return;
                        }
                        if (newPasswordInput !== confirmNewPassword) {
                          alert('New password and confirmation do not match.');
                          return;
                        }
                        try {
                          const res = await fetch('/api/user/me/change-password', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({ current_password: currentPassword, new_password: newPasswordInput })
                          });
                          const data = await res.json();
                          if (res.ok) {
                            alert('Password changed successfully.');
                            setCurrentPassword(''); setNewPasswordInput(''); setConfirmNewPassword('');
                          } else {
                            alert(data.detail || 'Change password failed');
                          }
                        } catch (e) {
                          console.error(e);
                          alert('Request failed');
                        }
                      }}
                    >Change Password</Button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h3>{currentUserData.full_name}</h3>
                <p className="text-gray-600 mt-1">
                  {currentUserData.job_title || "Product Manager"}
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Mail className="w-4 h-4" />
                    <span>{currentUserData.email}</span>
                  </div>
                  {currentUserData.location && (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>{currentUserData.location}</span>
                      </div>
                    </>
                  )}
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>
                      Joined {currentUserData.join_date || "Jan 2024"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">
                  {stat.label}
                </p>
                <p className={`${stat.color} mt-1`}>
                  {stat.value}
                </p>
              </div>
              <div
                className={`w-12 h-12 ${stat.bg} rounded-lg flex items-center justify-center`}
              >
                <stat.icon
                  className={`w-6 h-6 ${stat.color}`}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information */}
        <Card className="p-6">
          <h3 className="mb-4">Personal Information</h3>
          <div className="space-y-4">
            <div>
              <Label htmlFor="job_title">Job Title</Label>
              {isEditing ? (
                    <Input
                      id="jobTitle"
                      value={editedUser?.job_title || ""}
                      onChange={(e) =>
                        setEditedUser({
                          ...editedUser!,
                          job_title: e.target.value,
                        } as any)
                      }
                      placeholder="e.g. Product Manager"
                      className="mt-1"
                    />
              ) : (
                <p className="text-gray-900 mt-1">
                  {currentUserData.job_title || "Student"}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="phone">Phone Number</Label>
                  {isEditing ? (
                <Input
                  id="phone"
                  type="tel"
                  value={editedUser?.phone || ""}
                  onChange={(e) =>
                    setEditedUser({
                      ...editedUser!,
                      phone: e.target.value,
                    } as any)
                  }
                  placeholder="+1 (555) 123-4567"
                  className="mt-1"
                />
              ) : (
                <p className="text-gray-900 mt-1">
                  {currentUserData.phone || "+84 (981) 436-841"}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="location">Location</Label>
              {isEditing ? (
                <Input
                  id="location"
                  value={editedUser?.location || ""}
                  onChange={(e) =>
                    setEditedUser({
                      ...editedUser!,
                      location: e.target.value,
                    } as any)
                  }
                  placeholder="e.g. Ho Chi Minh, VN"
                  className="mt-1"
                />
              ) : (
                <p className="text-gray-900 mt-1">
                  {currentUserData.location || "Ho Chi Minh, VN"}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="bio">Bio</Label>
              {isEditing ? (
                <Textarea
                  id="bio"
                  value={editedUser?.bio || ""}
                  onChange={(e) =>
                    setEditedUser({
                      ...editedUser!,
                      bio: e.target.value,
                    } as any)
                  }
                  placeholder="Tell us about yourself..."
                  className="mt-1 min-h-24"
                />
              ) : (
                <p className="text-gray-900 mt-1">
                  {currentUserData.bio ||
                    "Computer Science Student at Ho Chi Minh City University of Technology."}
                </p>
              )}
            </div>
          </div>
        </Card>


        {/* Achievements */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-amber-600" />
            <h3>Achievements</h3>
          </div>
          <div className="space-y-3">
            {achievements.map((achievement, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border ${
                  achievement.achieved
                    ? "bg-amber-50 border-amber-200"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  {achievement.achieved ? (
                    <CheckCircle2 className="w-5 h-5 text-amber-600 mt-0.5" />
                  ) : (
                    <div className="w-5 h-5 border-2 border-gray-300 rounded-full mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p
                      className={
                        achievement.achieved
                          ? "text-gray-900"
                          : "text-gray-600"
                      }
                    >
                      {achievement.title}
                    </p>
                    <p className="text-gray-600 text-sm mt-1">
                      {achievement.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Notification Preferences */}
      <Card className="p-6">
        <h3 className="mb-4">Notification Preferences</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-900">
                Email Notifications
              </p>
              <p className="text-gray-600 text-sm">
                Receive email updates about your account
              </p>
            </div>
            <Switch
              // checked={notifications.email}
              // onCheckedChange={(checked) =>
              //   setNotifications({
              //     ...notifications,
              //     email: checked,
              //   })
              // }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-900">Task Reminders</p>
              <p className="text-gray-600 text-sm">
                Get reminded about upcoming deadlines
              </p>
            </div>
            <Switch
              // checked={notifications.taskReminders}
              // onCheckedChange={(checked) =>
              //   setNotifications({
              //     ...notifications,
              //     taskReminders: checked,
              //   })
              // }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-900">Project Updates</p>
              <p className="text-gray-600 text-sm">
                Get notified when projects are updated
              </p>
            </div>
            <Switch
              // checked={notifications.projectUpdates}
              // onCheckedChange={(checked) =>
              //   setNotifications({
              //     ...notifications,
              //     projectUpdates: checked,
              //   })
              // }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-900">Weekly Digest</p>
              <p className="text-gray-600 text-sm">
                Receive a weekly summary of your activity
              </p>
            </div>
            <Switch
              // checked={notifications.weeklyDigest}
              // onCheckedChange={(checked) =>
              //   setNotifications({
              //     ...notifications,
              //     weeklyDigest: checked,
              //   })
              // }
            />
          </div>
        </div>
      </Card>

      {/* Recent Activity */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          <h3>Recent Activity</h3>
        </div>
        <div className="space-y-4">
          {recentActivity.map((activity, index) => (
            <div key={index}>
              {index > 0 && <Separator className="my-4" />}
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2" />
                <div className="flex-1">
                  <p className="text-gray-900">
                    {activity.action}
                  </p>
                  <p className="text-gray-600 text-sm mt-1">
                    {activity.detail}
                  </p>
                  {activity.project && (
                    <Badge variant="outline" className="mt-2">
                      {activity.project}
                    </Badge>
                  )}
                </div>
                <span className="text-gray-500 text-sm">
                  {activity.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}