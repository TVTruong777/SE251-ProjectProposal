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
  Download,
  Send,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useState } from "react";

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

interface Task {
  id: string;
  title: string;
  description: string;
  project: string;
  projectId: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  status: "pending" | "in-progress" | "completed";
  assignedBy: string;
  submission?: Submission;
}

export default function Tasks() {
  const [selectedProject, setSelectedProject] =
    useState<string>("all");
  const [selectedStatus, setSelectedStatus] =
    useState<string>("all");
  const [selectedTask, setSelectedTask] = useState<Task | null>(
    null,
  );
  const [isSubmissionDialogOpen, setIsSubmissionDialogOpen] =
    useState(false);
  const [submissionComment, setSubmissionComment] =
    useState("");

  const tasks: Task[] = [
    {
      id: "1",
      title: "Hoàn thành code Matlab",
      description: "Hoàn thành code phần 1,2,3",
      project: "BTL Giải Tích 2",
      projectId: "1",
      dueDate: "2025-11-07",
      priority: "high",
      status: "in-progress",
      assignedBy: "John Doe",
      submission: {
        id: "s1",
        submittedAt: "2025-11-06 14:30",
        status: "submitted",
        comment: "Reviewed all mockups and added annotations",
        files: [
          {
            id: "f1",
            name: "Design_Review.pdf",
            size: "2.1 MB",
            type: "pdf",
          },
          {
            id: "f2",
            name: "Feedback_Notes.docx",
            size: "450 KB",
            type: "doc",
          },
        ],
      },
    },
    {
      id: "2",
      title: "Nghiên cứu thuật toán 36",
      description: "Nghiên cứu thuật toán thứ 36 về sorting",
      project: "BachKhoa Hackathon",
      projectId: "3",
      dueDate: "2025-11-08",
      priority: "medium",
      status: "pending",
      assignedBy: "Emily Chen",
    },
    {
      id: "3",
      title: "Client presentation prep",
      description: "Prepare slides and demo for client meeting",
      project: "Website Redesign",
      projectId: "1",
      dueDate: "2025-11-09",
      priority: "high",
      status: "in-progress",
      assignedBy: "John Doe",
      submission: {
        id: "s3",
        submittedAt: "2025-11-05 16:45",
        status: "approved",
        comment: "Presentation deck ready for review",
        files: [
          {
            id: "f5",
            name: "Client_Presentation.pptx",
            size: "8.3 MB",
            type: "ppt",
          },
        ],
        feedback:
          "Great work! Approved for the client meeting.",
      },
    },
    {
      id: "4",
      title: "Test mobile responsiveness",
      description: "Test all pages on various mobile devices",
      project: "Mobile App Redesign",
      projectId: "2",
      dueDate: "2025-11-10",
      priority: "high",
      status: "pending",
      assignedBy: "Sarah Johnson",
    },
    {
      id: "5",
      title: "Database optimization",
      description: "Optimize slow queries and add indexes",
      project: "Backend API v2",
      projectId: "3",
      dueDate: "2025-11-12",
      priority: "medium",
      status: "pending",
      assignedBy: "David Lee",
    },
    {
      id: "6",
      title: "Social media campaign assets",
      description: "Create graphics for Instagram and Facebook",
      project: "Marketing Campaign Q4",
      projectId: "4",
      dueDate: "2025-11-15",
      priority: "low",
      status: "pending",
      assignedBy: "Mike Chen",
    },
    {
      id: "7",
      title: "Setup CI/CD pipeline",
      description: "Configure automated testing and deployment",
      project: "Backend API v2",
      projectId: "3",
      dueDate: "2025-11-11",
      priority: "high",
      status: "in-progress",
      assignedBy: "David Lee",
      submission: {
        id: "s7",
        submittedAt: "2025-11-04 11:20",
        status: "revision-requested",
        comment: "Initial CI/CD setup with GitHub Actions",
        files: [
          {
            id: "f7",
            name: "pipeline-config.yml",
            size: "12 KB",
            type: "yml",
          },
        ],
        feedback:
          "Please add staging environment deployment before production.",
      },
    },
    {
      id: "8",
      title: "Data validation rules",
      description: "Implement validation for user input forms",
      project: "Data Migration",
      projectId: "6",
      dueDate: "2025-11-13",
      priority: "medium",
      status: "pending",
      assignedBy: "Alex Brown",
    },
    {
      id: "9",
      title: "User acceptance testing",
      description: "Coordinate UAT with key stakeholders",
      project: "Website Redesign",
      projectId: "1",
      dueDate: "2025-11-14",
      priority: "medium",
      status: "pending",
      assignedBy: "John Doe",
    },
    {
      id: "10",
      title: "Performance benchmarking",
      description: "Run load tests and measure response times",
      project: "Backend API v2",
      projectId: "3",
      dueDate: "2025-11-16",
      priority: "low",
      status: "completed",
      assignedBy: "Emily Chen",
    },
  ];

  const projects = Array.from(
    new Set(tasks.map((t) => t.project)),
  );

  const filteredTasks = tasks.filter((task) => {
    const projectMatch =
      selectedProject === "all" ||
      task.project === selectedProject;
    const statusMatch =
      selectedStatus === "all" ||
      task.status === selectedStatus;
    return projectMatch && statusMatch;
  });

  const groupedTasks = filteredTasks.reduce(
    (acc, task) => {
      if (!acc[task.project]) {
        acc[task.project] = [];
      }
      acc[task.project].push(task);
      return acc;
    },
    {} as Record<string, Task[]>,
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
      case "in-progress":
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

  const handleViewSubmission = (task: Task) => {
    setSelectedTask(task);
    setIsSubmissionDialogOpen(true);
  };

  const handleSubmit = () => {
    // Mock submission - in production, this would upload files and save to backend
    setIsSubmissionDialogOpen(false);
    setSubmissionComment("");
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
                {projects.map((project) => (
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
                <SelectItem value="in-progress">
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
                (t) => t.status === "in-progress",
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
                  const dueInfo = getDaysUntilDue(task.dueDate);
                  return (
                    <Card
                      key={task.id}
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
                              <Button
                                size="sm"
                                variant="ghost"
                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Download className="w-4 h-4" />
                              </Button>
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
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors cursor-pointer">
                          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                          <p className="text-gray-600">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-gray-500 text-sm mt-1">
                            PDF, DOC, DOCX, ZIP (max 10MB)
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() =>
                    setIsSubmissionDialogOpen(false)
                  }
                >
                  {selectedTask.submission ? "Close" : "Cancel"}
                </Button>
                {(!selectedTask.submission ||
                  selectedTask.submission.status ===
                    "revision-requested") && (
                  <Button
                    onClick={handleSubmit}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {selectedTask.submission
                      ? "Resubmit"
                      : "Submit"}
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