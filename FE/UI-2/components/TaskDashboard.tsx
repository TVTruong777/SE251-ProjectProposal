import { useState } from 'react';
import { ArrowLeft, Users, CheckCircle2, Clock, AlertTriangle, TrendingUp, Calendar, Target } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Progress } from './ui/progress';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import type { Task } from './TaskCard';

interface TaskDashboardProps {
  projectId: string;
  projectName: string;
  tasks: Task[];
  onBack: () => void;
  onViewBoard: () => void;
}

export function TaskDashboard({ projectId, projectName, tasks, onBack, onViewBoard }: TaskDashboardProps) {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in-progress').length;
  const reviewTasks = tasks.filter(t => t.status === 'review').length;
  const overdueTasks = tasks.filter(t => new Date(t.dueDate) < new Date() && t.status !== 'done').length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const urgentTasks = tasks.filter(t => t.priority === 'urgent' && t.status !== 'done');
  const highPriorityTasks = tasks.filter(t => t.priority === 'high' && t.status !== 'done');

  const upcomingDeadlines = tasks
    .filter(t => t.status !== 'done')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  // Member statistics
  const memberStats = tasks.reduce((acc, task) => {
    task.assignees.forEach(assignee => {
      if (!acc[assignee.id]) {
        acc[assignee.id] = {
          name: assignee.name,
          total: 0,
          completed: 0,
          inProgress: 0,
        };
      }
      acc[assignee.id].total++;
      if (task.status === 'done') acc[assignee.id].completed++;
      if (task.status === 'in-progress') acc[assignee.id].inProgress++;
    });
    return acc;
  }, {} as Record<string, { name: string; total: number; completed: number; inProgress: number }>);

  const topPerformers = Object.entries(memberStats)
    .map(([id, stats]) => ({ id, ...stats }))
    .sort((a, b) => b.completed - a.completed)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={onBack} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-gray-900">{projectName}</h1>
                <p className="text-sm text-gray-500">Dashboard Overview</p>
              </div>
            </div>
            <Button onClick={onViewBoard} className="bg-blue-600 hover:bg-blue-700 gap-2">
              <Target className="h-4 w-4" />
              View Task Board
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
            <div className="flex items-center justify-between mb-3">
              <CheckCircle2 className="h-8 w-8 opacity-80" />
              <span className="text-3xl">{completedTasks}</span>
            </div>
            <h3 className="text-sm opacity-90">Completed Tasks</h3>
            <p className="text-xs opacity-75 mt-1">{completionRate}% completion rate</p>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-yellow-500 to-orange-500 text-white border-0">
            <div className="flex items-center justify-between mb-3">
              <Clock className="h-8 w-8 opacity-80" />
              <span className="text-3xl">{inProgressTasks}</span>
            </div>
            <h3 className="text-sm opacity-90">In Progress</h3>
            <p className="text-xs opacity-75 mt-1">{reviewTasks} in review</p>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-red-500 to-pink-500 text-white border-0">
            <div className="flex items-center justify-between mb-3">
              <AlertTriangle className="h-8 w-8 opacity-80" />
              <span className="text-3xl">{overdueTasks}</span>
            </div>
            <h3 className="text-sm opacity-90">Overdue Tasks</h3>
            <p className="text-xs opacity-75 mt-1">Requires attention</p>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-purple-500 to-indigo-500 text-white border-0">
            <div className="flex items-center justify-between mb-3">
              <TrendingUp className="h-8 w-8 opacity-80" />
              <span className="text-3xl">{totalTasks}</span>
            </div>
            <h3 className="text-sm opacity-90">Total Tasks</h3>
            <p className="text-xs opacity-75 mt-1">All project tasks</p>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Progress Overview */}
            <Card className="p-6">
              <h2 className="text-gray-900 mb-6">Project Progress</h2>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">Overall Completion</span>
                    <span className="text-gray-900">{completionRate}%</span>
                  </div>
                  <Progress value={completionRate} className="h-3" />
                </div>
                <div className="grid grid-cols-4 gap-3 mt-6">
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="h-2 w-2 bg-gray-400 rounded-full mx-auto mb-2" />
                    <p className="text-xs text-gray-500">To Do</p>
                    <p className="text-gray-900">{tasks.filter(t => t.status === 'todo').length}</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="h-2 w-2 bg-blue-500 rounded-full mx-auto mb-2" />
                    <p className="text-xs text-gray-500">In Progress</p>
                    <p className="text-gray-900">{inProgressTasks}</p>
                  </div>
                  <div className="text-center p-3 bg-yellow-50 rounded-lg">
                    <div className="h-2 w-2 bg-yellow-500 rounded-full mx-auto mb-2" />
                    <p className="text-xs text-gray-500">Review</p>
                    <p className="text-gray-900">{reviewTasks}</p>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="h-2 w-2 bg-green-500 rounded-full mx-auto mb-2" />
                    <p className="text-xs text-gray-500">Done</p>
                    <p className="text-gray-900">{completedTasks}</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* High Priority Tasks */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-gray-900">High Priority Tasks</h2>
                <Badge variant="destructive">{urgentTasks.length + highPriorityTasks.length}</Badge>
              </div>
              <div className="space-y-3">
                {[...urgentTasks, ...highPriorityTasks].slice(0, 5).map((task) => (
                  <div key={task.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className={`mt-1 h-2 w-2 rounded-full ${
                      task.priority === 'urgent' ? 'bg-red-500' : 'bg-orange-500'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm text-gray-900 truncate">{task.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                        <div className="flex -space-x-1">
                          {task.assignees.slice(0, 2).map((assignee) => (
                            <Avatar key={assignee.id} className="h-5 w-5 border border-white">
                              <AvatarFallback className="text-xs bg-blue-500 text-white">
                                {assignee.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {urgentTasks.length + highPriorityTasks.length === 0 && (
                  <p className="text-center text-gray-400 py-8 text-sm">No high priority tasks</p>
                )}
              </div>
            </Card>

            {/* Team Performance */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-gray-900">Team Performance</h2>
                <Users className="h-5 w-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                {topPerformers.map((member) => (
                  <div key={member.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs">
                            {member.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm text-gray-900">{member.name}</p>
                          <p className="text-xs text-gray-500">
                            {member.completed}/{member.total} completed
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {member.inProgress} active
                      </Badge>
                    </div>
                    <Progress value={(member.completed / member.total) * 100} className="h-2" />
                  </div>
                ))}
                {topPerformers.length === 0 && (
                  <p className="text-center text-gray-400 py-8 text-sm">No team members assigned</p>
                )}
              </div>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Upcoming Deadlines */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-blue-600" />
                <h2 className="text-gray-900">Upcoming Deadlines</h2>
              </div>
              <div className="space-y-3">
                {upcomingDeadlines.map((task) => {
                  const daysUntil = Math.ceil((new Date(task.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                  const isUrgent = daysUntil <= 2;
                  const isOverdue = daysUntil < 0;

                  return (
                    <div key={task.id} className={`p-3 rounded-lg border-l-4 ${
                      isOverdue ? 'bg-red-50 border-red-500' :
                      isUrgent ? 'bg-orange-50 border-orange-500' :
                      'bg-blue-50 border-blue-500'
                    }`}>
                      <h3 className="text-sm text-gray-900 mb-1">{task.title}</h3>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${
                          isOverdue ? 'text-red-600' :
                          isUrgent ? 'text-orange-600' :
                          'text-blue-600'
                        }`}>
                          {isOverdue ? `${Math.abs(daysUntil)} days overdue` :
                           daysUntil === 0 ? 'Due today' :
                           daysUntil === 1 ? 'Due tomorrow' :
                           `${daysUntil} days left`}
                        </span>
                        <Badge className={`text-xs ${
                          task.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                          task.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {task.priority}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
                {upcomingDeadlines.length === 0 && (
                  <p className="text-center text-gray-400 py-8 text-sm">No upcoming deadlines</p>
                )}
              </div>
            </Card>

            {/* Task Distribution by Priority */}
            <Card className="p-6">
              <h2 className="text-gray-900 mb-4">Priority Distribution</h2>
              <div className="space-y-3">
                {['urgent', 'high', 'medium', 'low'].map((priority) => {
                  const count = tasks.filter(t => t.priority === priority).length;
                  const percentage = totalTasks > 0 ? (count / totalTasks) * 100 : 0;
                  const colors = {
                    urgent: 'bg-red-500',
                    high: 'bg-orange-500',
                    medium: 'bg-yellow-500',
                    low: 'bg-blue-500',
                  };

                  return (
                    <div key={priority}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-600 capitalize">{priority}</span>
                        <span className="text-gray-900">{count}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${colors[priority as keyof typeof colors]} transition-all duration-300`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
