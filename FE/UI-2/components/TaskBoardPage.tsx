import { useState } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Plus, Filter, Search, ArrowLeft } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { TaskCard, type Task } from './TaskCard';
import { CreateTaskModal } from './CreateTaskModal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const ITEM_TYPE = 'TASK';

interface DraggableTaskProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onStatusChange: (taskId: string, newStatus: Task['status']) => void;
}

function DraggableTask({ task, onEdit, onDelete, onStatusChange }: DraggableTaskProps) {
  const [{ isDragging }, drag] = useDrag({
    type: ITEM_TYPE,
    item: { id: task.id, status: task.status },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  return (
    <div ref={drag}>
      <TaskCard task={task} onEdit={onEdit} onDelete={onDelete} isDragging={isDragging} />
    </div>
  );
}

interface ColumnProps {
  status: Task['status'];
  title: string;
  tasks: Task[];
  onDrop: (taskId: string, newStatus: Task['status']) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  color: string;
}

function Column({ status, title, tasks, onDrop, onEdit, onDelete, color }: ColumnProps) {
  const [{ isOver }, drop] = useDrop({
    accept: ITEM_TYPE,
    drop: (item: { id: string; status: Task['status'] }) => {
      if (item.status !== status) {
        onDrop(item.id, status);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  return (
    <div
      ref={drop}
      className={`flex-1 min-w-[300px] bg-gray-50 rounded-xl p-4 transition-all ${
        isOver ? 'ring-2 ring-blue-400 bg-blue-50' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`h-3 w-3 rounded-full ${color}`} />
          <h3 className="text-gray-900">{title}</h3>
          <span className="text-sm text-gray-500">({tasks.length})</span>
        </div>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => (
          <DraggableTask
            key={task.id}
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
            onStatusChange={onDrop}
          />
        ))}
        {tasks.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">
            No tasks
          </div>
        )}
      </div>
    </div>
  );
}

interface TaskBoardPageProps {
  projectId: string;
  projectName: string;
  onBack: () => void;
}

// Mock members data
const mockMembers = [
  { id: '1', name: 'Alice Johnson' },
  { id: '2', name: 'Bob Smith' },
  { id: '3', name: 'Carol White' },
  { id: '4', name: 'David Brown' },
  { id: '5', name: 'Emma Davis' },
];

// Mock tasks data
const initialTasks: Task[] = [
  {
    id: '1',
    title: 'Design system architecture',
    description: 'Create comprehensive system architecture documentation',
    status: 'todo',
    priority: 'high',
    assignees: [mockMembers[0], mockMembers[1]],
    dueDate: '2025-10-28',
    tags: ['architecture', 'documentation'],
    projectId: '1',
    createdAt: '2025-10-20',
  },
  {
    id: '2',
    title: 'Implement authentication',
    description: 'Set up user authentication with OAuth',
    status: 'in-progress',
    priority: 'urgent',
    assignees: [mockMembers[2]],
    dueDate: '2025-10-26',
    tags: ['backend', 'security'],
    projectId: '1',
    createdAt: '2025-10-21',
  },
  {
    id: '3',
    title: 'Design UI mockups',
    description: 'Create high-fidelity mockups for main pages',
    status: 'review',
    priority: 'medium',
    assignees: [mockMembers[3], mockMembers[4]],
    dueDate: '2025-10-27',
    tags: ['design', 'UI'],
    projectId: '1',
    createdAt: '2025-10-22',
  },
  {
    id: '4',
    title: 'Set up CI/CD pipeline',
    description: 'Configure automated testing and deployment',
    status: 'done',
    priority: 'medium',
    assignees: [mockMembers[1]],
    dueDate: '2025-10-24',
    tags: ['devops', 'automation'],
    projectId: '1',
    createdAt: '2025-10-19',
  },
];

const columns = [
  { status: 'todo' as const, title: 'To Do', color: 'bg-gray-400' },
  { status: 'in-progress' as const, title: 'In Progress', color: 'bg-blue-500' },
  { status: 'review' as const, title: 'Review', color: 'bg-yellow-500' },
  { status: 'done' as const, title: 'Done', color: 'bg-green-500' },
];

export function TaskBoardPage({ projectId, projectName, onBack }: TaskBoardPageProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');

  const handleStatusChange = (taskId: string, newStatus: Task['status']) => {
    setTasks(tasks.map(task => task.id === taskId ? { ...task, status: newStatus } : task));
  };

  const handleCreateTask = (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...taskData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    };
    setTasks([...tasks, newTask]);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsCreateModalOpen(true);
  };

  const handleUpdateTask = (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    if (editingTask) {
      setTasks(tasks.map(t => t.id === editingTask.id ? { ...t, ...taskData } : t));
      setEditingTask(null);
    }
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(tasks.filter(t => t.id !== taskId));
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
    const matchesMember = memberFilter === 'all' || task.assignees.some(a => a.id === memberFilter);
    return matchesSearch && matchesPriority && matchesMember;
  });

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="max-w-[1600px] mx-auto px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={onBack} className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <div>
                  <h1 className="text-gray-900">{projectName}</h1>
                  <p className="text-sm text-gray-500">Task Board</p>
                </div>
              </div>
              <Button onClick={() => setIsCreateModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 gap-2">
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            </div>

            {/* Filters */}
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
              <Select value={memberFilter} onValueChange={setMemberFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Members" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Members</SelectItem>
                  {mockMembers.map(member => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Board */}
        <div className="max-w-[1600px] mx-auto px-6 py-6">
          <div className="flex gap-4 overflow-x-auto pb-4">
            {columns.map((column) => (
              <Column
                key={column.status}
                status={column.status}
                title={column.title}
                tasks={filteredTasks.filter(task => task.status === column.status)}
                onDrop={handleStatusChange}
                onEdit={handleEditTask}
                onDelete={handleDeleteTask}
                color={column.color}
              />
            ))}
          </div>
        </div>

        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setEditingTask(null);
          }}
          onCreateTask={editingTask ? handleUpdateTask : handleCreateTask}
          editTask={editingTask}
          projectId={projectId}
          availableMembers={mockMembers}
        />
      </div>
    </DndProvider>
  );
}
