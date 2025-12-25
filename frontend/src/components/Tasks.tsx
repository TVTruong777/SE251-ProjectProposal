import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "./ui/dialog";
import {
  Calendar,
  Clock,
  AlertCircle,
  Upload,
  FileText,
  Send,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import axios from 'axios';

const BASE_URL = "/api/task/project_list_with_tasks";
const SUBMISSION_API = "http://127.0.0.1:8000/api/submission";

interface Submission {
  id: string;
  submittedAt: string;
  status:
    | "submitted"
    | "approved"
    | "rejected"
    | "revision-requested";
  comment: string;
  files: {
    id: string;
    name: string;
    size: string;
    type: string;
  }[];
  feedback?: string;
}

interface BackendTask {
  task_id: number; // Use number as id in backend is likely an integer
  title: string;
  description: string;
  assignee_id: number; // You should probably keep this for context
  assigned_by: string;
  status: "pending" | "in_progress" | "completed";
  priority: "high" | "medium" | "low";
  due_date: string;
}

// 2. Interface for the Project as returned by the Backend
interface ProjectWithTasks {
  project_id: number;
  name: string;
  description: string;
  status: string; // e.g., "active", "completed"
  progress_percent: number;
  deadline: string;
  created_by: number; // Assuming user ID
  role: string;
  joined_at: string;
  tasks: BackendTask[]; // List of tasks assigned to the current user in this project
}

// 3. Interface for the Task used in your Component (modified for structure)
// We will map the Backend structure into this structure.
interface FrontendTask {
  task_id: string; // Keep as string for key purposes if you prefer
  title: string;
  description: string;
  project: string; // Project name
  projectId: string; // Project ID
  priority: "high" | "medium" | "low"; // You'll need to map a field to this
  status: "pending" | "in_progress" | "completed"; // You'll need to map a field to this
  assignedBy: string; // You'll need to fetch/map the name of the assignee
  submission?: Submission; // Keep if you use it
  due_date: string;
}

export default function Tasks() {
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedTask, setSelectedTask] = useState<FrontendTask | null>(null);

  // New state for storing the fetched raw data
  const [projectData, setProjectData] = useState<ProjectWithTasks[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmissionDialogOpen, setIsSubmissionDialogOpen] =
    useState(false);
  const [submissionComment, setSubmissionComment] =
    useState("");
  const [submissionFiles, setSubmissionFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchProjectAndTaskData = async () => {
      setLoading(true);
      setError(null);
      try {
        // You'll need to handle authentication (e.g., passing a token in headers)
        const response = await fetch(BASE_URL, { // Assuming this is your update endpoint
        method: "GET", // Use PATCH for partial updates (recommended)
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include"
      });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: ProjectWithTasks[] = await response.json();
        setProjectData(data);
      } catch (err) {
        // Cast to Error if not already an Error object
        const message = err instanceof Error ? err.message : "An unknown error occurred";
        setError(`Failed to fetch data: ${message}`);
        console.error("Fetching error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProjectAndTaskData();
  }, []);

  const allFrontendTasks: FrontendTask[] = useMemo(() => {
    if (projectData.length === 0) return [];

    // Flatten the array of projects (each containing an array of tasks)
    // into a single array of tasks, and transform the types.
    return projectData.flatMap(project =>
      project.tasks.map(task => ({
        task_id: task.task_id.toString(),
        title: task.title,
        description: task.description,
        project: project.name, // Use project name
        projectId: project.project_id.toString(), // Use project ID
        // NOTE: You must ensure 'due_date', 'priority', and 'task_status'
        // are returned by your backend and match your frontend expected format.
        priority: task.priority.toLowerCase() as "high" | "medium" | "low", // Ensure type casting
        status: task.status.toLowerCase() as "pending" | "in_progress" | "completed", // Ensure type casting
        assignedBy: `${task.assigned_by}`, // Placeholder
        submission: undefined, // You'll need logic to fetch/map submission data
        due_date: task.due_date,
      }))
    );
  }, [projectData])

  const projectsForFilter = useMemo(() => {
    return Array.from(new Set(projectData.map((p) => p.name)));
  }, [projectData]);

  const filteredTasks = useMemo(() => {
    return allFrontendTasks.filter((task) => {
      const projectMatch =
        selectedProject === "all" || task.project === selectedProject;
      const statusMatch =
        selectedStatus === "all" || task.status === selectedStatus;
      return projectMatch && statusMatch;
    });
  }, [allFrontendTasks, selectedProject, selectedStatus]);

  if (loading) {
    return <div>Loading tasks...</div>;
  }

  if (error) {
    return <div style={{ color: "red" }}>Error: {error}</div>;
  }

  const groupedTasks = filteredTasks.reduce(
    (acc, task) => {
      if (!acc[task.project]) {
        acc[task.project] = [];
      }
      acc[task.project].push(task);
      return acc;
    },
    {} as Record<string, FrontendTask[]>,
  );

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-700";
      case "in_progress":
        return "bg-blue-100 text-blue-700";
      case "pending":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getDaysUntilDue = (dueDate: string) => {
    const today = new Date("2025-11-06");
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(
      diffTime / (1000 * 60 * 60 * 24),
    );

    if (diffDays === 0) return { text: "Today", urgent: true };
    if (diffDays === 1)
      return { text: "Tomorrow", urgent: true };
    if (diffDays < 0)
      return {
        text: `${Math.abs(diffDays)} days overdue`,
        urgent: true,
      };
    if (diffDays <= 3)
      return { text: `In ${diffDays} days`, urgent: true };
    return { text: `In ${diffDays} days`, urgent: false };
  };

  const getSubmissionStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return {
          color: "bg-blue-100 text-blue-700 border-blue-200",
          icon: Send,
        };
      case "approved":
        return {
          color: "bg-green-100 text-green-700 border-green-200",
          icon: CheckCircle2,
        };
      case "rejected":
        return {
          color: "bg-red-100 text-red-700 border-red-200",
          icon: XCircle,
        };
      case "revision-requested":
        return {
          color:
            "bg-orange-100 text-orange-700 border-orange-200",
          icon: AlertCircle,
        };
      default:
        return {
          color: "bg-gray-100 text-gray-700 border-gray-200",
          icon: FileText,
        };
    }
  };

  const handleViewSubmission = async (task: FrontendTask) => {
    setSelectedTask(task);
    
    // Fetch submission if exists
    try {
      const response = await axios.get(`${SUBMISSION_API}/task/${task.task_id}`, {
        withCredentials: true
      });
      
      if (response.data) {
        // Update task with submission data
        task.submission = {
          id: response.data.submission_id.toString(),
          submittedAt: new Date(response.data.submitted_at).toLocaleString(),
          status: response.data.status as any,
          comment: response.data.comment || '',
          files: response.data.attachments.map((att: any) => ({
            id: att.attachment_id.toString(),
            name: att.name,
            size: `${(att.file_size / 1024).toFixed(2)} KB`,
            type: att.file_type
          })),
          feedback: response.data.feedback
        };
      }
    } catch (error) {
      console.error('Failed to fetch submission:', error);
    }
    
    setIsSubmissionDialogOpen(true);
  };

  // Ensure FormData is correctly appended and logged
  const handleSubmit = async () => {
    if (!selectedTask || !submissionComment.trim()) {
      alert('Please enter a comment');
      return;
    }

    setIsSubmitting(true);
    try {
      console.log('=== SUBMISSION START ===');
      console.log('Task ID:', selectedTask.task_id);
      console.log('Comment:', submissionComment);
      console.log('Files count:', submissionFiles.length);
      console.log('Files:', submissionFiles);
      console.log('Cookies:', document.cookie);

      const formData = new FormData();
      formData.append('comment', submissionComment);

      // Add files
      submissionFiles.forEach((file, index) => {
        console.log(`Adding file ${index + 1}:`, file.name, file.size, file.type);
        formData.append('files', file);
      });

      console.log('FormData entries:');
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await axios.post(
        `http://127.0.0.1:8000/api/submission/task/${selectedTask.task_id}`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true
        }
      );

      console.log('Submit response:', response.data);
      console.log('=== SUBMISSION SUCCESS ===');

      alert('Task submitted successfully!');
      setIsSubmissionDialogOpen(false);
      setSubmissionComment("");
      setSubmissionFiles([]);

      // Refresh tasks
      window.location.reload();
    } catch (error: any) {
      console.error('=== SUBMISSION ERROR ===');
      console.error('Error object:', error);
      console.error('Error response:', error.response);
      console.error('Error status:', error.response?.status);
      console.error('Error data:', error.response?.data);
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to submit task';
      alert(`Error: ${errorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2>Tasks</h2>
        <p className="text-gray-600 mt-1">
          All tasks assigned to you across projects
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="text-sm text-gray-600 mb-2 block">
              Filter by Project
            </label>
            <Select
              value={selectedProject}
              onValueChange={setSelectedProject}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  All Projects
                </SelectItem>
                {projectsForFilter.map((project) => (
                  <SelectItem key={project} value={project}>
                    {project}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <label className="text-sm text-gray-600 mb-2 block">
              Filter by Status
            </label>
            <Select
              value={selectedStatus}
              onValueChange={setSelectedStatus}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">
                  In Progress
                </SelectItem>
                <SelectItem value="completed">
                  Completed
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Task Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-gray-600 text-sm">Total Tasks</p>
          <p className="text-gray-900 mt-1">
            {filteredTasks.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-gray-600 text-sm">In Progress</p>
          <p className="text-blue-600 mt-1">
            {
              filteredTasks.filter(
                (t) => t.status === "in_progress",
              ).length
            }
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-gray-600 text-sm">Completed</p>
          <p className="text-green-600 mt-1">
            {
              filteredTasks.filter(
                (t) => t.status === "completed",
              ).length
            }
          </p>
        </Card>
      </div>

      {/* Grouped Tasks */}
      <div className="space-y-6">
        {Object.entries(groupedTasks).map(
          ([projectName, projectTasks]) => (
            <div key={projectName}>
              <div className="flex items-center gap-2 mb-4">
                <h3>{projectName}</h3>
                <Badge variant="secondary">
                  {projectTasks.length}
                </Badge>
              </div>
              <div className="space-y-3">
                {projectTasks.map((task) => {
                  const dueInfo = getDaysUntilDue(task.due_date);
                  return (
                    <Card
                      key={task.task_id}
                      className="p-5 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start gap-4">
                        <Checkbox
                          className="mt-1"
                          checked={task.status === "completed"}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <div className="flex-1">
                              <h4
                                className={`text-gray-900 ${task.status === "completed" ? "line-through text-gray-500" : ""}`}
                              >
                                {task.title}
                              </h4>
                              <p className="text-gray-600 text-sm mt-1">
                                {task.description}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Badge
                                className={getPriorityColor(
                                  task.priority,
                                )}
                                variant="outline"
                              >
                                {task.priority}
                              </Badge>
                              <Badge
                                className={getStatusColor(
                                  task.status,
                                )}
                                variant="outline"
                              >
                                {task.status}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center flex-wrap gap-4 text-sm mt-3">
                            <div
                              className={`flex items-center gap-1 ${dueInfo.urgent ? "text-red-600" : "text-gray-600"}`}
                            >
                              <Calendar className="w-4 h-4" />
                              <span>{task.dueDate}</span>
                            </div>
                            <span className="text-gray-400">
                              •
                            </span>
                            <div
                              className={`flex items-center gap-1 ${dueInfo.urgent ? "text-red-600" : "text-gray-600"}`}
                            >
                              <Clock className="w-4 h-4" />
                              <span>{dueInfo.text}</span>
                            </div>
                            <span className="text-gray-400">
                              •
                            </span>
                            <span className="text-gray-600">
                              Assigned by {task.assignedBy}
                            </span>
                          </div>

                          {/* Submission Section */}
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            {task.submission ? (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Upload className="w-4 h-4 text-gray-600" />
                                    <span className="text-sm text-gray-600">
                                      Submission
                                    </span>
                                    <Badge
                                      className={
                                        getSubmissionStatusBadge(
                                          task.submission
                                            .status,
                                        ).color
                                      }
                                      variant="outline"
                                    >
                                      {task.submission.status.replace(
                                        "-",
                                        " ",
                                      )}
                                    </Badge>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      handleViewSubmission(task)
                                    }
                                  >
                                    View Details
                                  </Button>
                                </div>
                                {task.submission.feedback && (
                                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                                    <p className="text-sm text-amber-900">
                                      <strong>Feedback:</strong>{" "}
                                      {task.submission.feedback}
                                    </p>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleViewSubmission(task)
                                }
                                className="w-full"
                              >
                                <Upload className="w-4 h-4 mr-2" />
                                Submit Work
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ),
        )}
      </div>

      {filteredTasks.length === 0 && (
        <Card className="p-12 text-center">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">
            No tasks found with the selected filters
          </p>
        </Card>
      )}

      {/* Submission Dialog */}
      <Dialog
        open={isSubmissionDialogOpen}
        onOpenChange={setIsSubmissionDialogOpen}
      >
        <DialogContent
          className="max-w-2xl"
          aria-describedby="submission-description"
        >
          {selectedTask && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {selectedTask.submission
                    ? "Submission Details"
                    : "Submit Work"}
                </DialogTitle>
                <DialogDescription id="submission-description">
                  {selectedTask.submission
                    ? "View your submitted work and feedback"
                    : "Upload your work and add notes for this task"}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                <div>
                  <h4 className="text-gray-900 mb-1">
                    {selectedTask.title}
                  </h4>
                  <p className="text-gray-600 text-sm">
                    {selectedTask.description}
                  </p>
                </div>

                {selectedTask.submission ? (
                  <>
                    {/* Existing Submission */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <label className="text-sm">
                          Status
                        </label>
                        <Badge
                          className={
                            getSubmissionStatusBadge(
                              selectedTask.submission.status,
                            ).color
                          }
                          variant="outline"
                        >
                          {selectedTask.submission.status.replace(
                            "-",
                            " ",
                          )}
                        </Badge>
                      </div>
                      <div className="mb-3">
                        <label className="text-sm text-gray-600">
                          Submitted At
                        </label>
                        <p className="text-gray-900">
                          {selectedTask.submission.submittedAt}
                        </p>
                      </div>
                      <div className="mb-4">
                        <label className="text-sm text-gray-600">
                          Comment
                        </label>
                        <p className="text-gray-900">
                          {selectedTask.submission.comment}
                        </p>
                      </div>
                    </div>

                    {/* Submitted Files */}
                    <div>
                      <label className="text-sm text-gray-600 mb-3 block">
                        Submitted Files
                      </label>
                      <div className="space-y-2">
                        {selectedTask.submission.files.map(
                          (file) => (
                            <div
                              key={file.id}
                              className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                            >
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <FileText className="w-5 h-5 text-blue-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-gray-900 text-sm truncate">
                                  {file.name}
                                </p>
                                <p className="text-gray-600 text-xs">
                                  {file.size}
                                </p>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    </div>

                    {/* Feedback */}
                    {selectedTask.submission.feedback && (
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          Feedback
                        </label>
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                          <p className="text-amber-900">
                            {selectedTask.submission.feedback}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Resubmit if needed */}
                    {selectedTask.submission.status ===
                      "revision-requested" && (
                      <div className="pt-4 border-t border-gray-200">
                        <h4 className="mb-3">Resubmit Work</h4>
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm text-gray-600 mb-2 block">
                              Comment
                            </label>
                            <Textarea
                              placeholder="Add comments about your resubmission..."
                              value={submissionComment}
                              onChange={(e) =>
                                setSubmissionComment(
                                  e.target.value,
                                )
                              }
                              rows={3}
                            />
                          </div>
                          <div>
                            <label className="text-sm text-gray-600 mb-2 block">
                              Upload Files
                            </label>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer">
                              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                              <p className="text-gray-600 text-sm">
                                Click to upload or drag and drop
                              </p>
                              <p className="text-gray-500 text-xs mt-1">
                                PDF, DOC, DOCX, ZIP (max 10MB)
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {/* New Submission */}
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          Comment
                        </label>
                        <Textarea
                          placeholder="Add comments about your submission..."
                          value={submissionComment}
                          onChange={(e) =>
                            setSubmissionComment(e.target.value)
                          }
                          rows={4}
                        />
                      </div>
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          Upload Files
                        </label>
                        <input
                          type="file"
                          multiple
                          onChange={(e) => {
                            if (e.target.files) {
                              setSubmissionFiles(Array.from(e.target.files));
                            }
                          }}
                          className="hidden"
                          id="file-upload"
                        />
                        <label
                          htmlFor="file-upload"
                          className="block border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
                        >
                          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                          <p className="text-gray-600">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-gray-500 text-sm mt-1">
                            PDF, DOC, DOCX, ZIP (max 10MB)
                          </p>
                        </label>
                        {submissionFiles.length > 0 && (
                          <div className="mt-3 space-y-2">
                            {submissionFiles.map((file, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                                <FileText className="w-4 h-4" />
                                <span>{file.name}</span>
                                <span className="text-gray-400">({(file.size / 1024).toFixed(2)} KB)</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsSubmissionDialogOpen(false);
                    setSubmissionComment("");
                    setSubmissionFiles([]);
                  }}
                >
                  {selectedTask.submission ? "Close" : "Cancel"}
                </Button>
                {(!selectedTask.submission ||
                  selectedTask.submission.status ===
                    "revision-requested") && (
                  <Button
                    onClick={handleSubmit}
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={isSubmitting || !submissionComment.trim()}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {isSubmitting ? 'Submitting...' : (selectedTask.submission
                      ? "Resubmit"
                      : "Submit")}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}