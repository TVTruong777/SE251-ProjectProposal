import { motion } from 'motion/react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Users, ListTodo, UserCog } from 'lucide-react';
import { Button } from './ui/button';

interface ProjectCardProps {
  project: {
    id: string;
    name: string;
    description: string;
    color: string;
    memberCount: number;
    members: { name: string; avatar?: string }[];
  };
  onClick: () => void;
  onViewTasks: () => void;
}

export function ProjectCard({ project, onClick, onViewTasks }: ProjectCardProps) {
  return (
    <motion.div
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-2xl p-6 shadow-md hover:shadow-2xl relative overflow-hidden group flex flex-col"
    >
      {/* Color accent bar */}
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ backgroundColor: project.color }}
      />
      
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${project.color}20` }}
        >
          <div
            className="w-6 h-6 rounded-lg"
            style={{ backgroundColor: project.color }}
          />
        </div>
      </div>

      <div className="flex-1">
        <h3 className="mb-2">{project.name}</h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {project.description}
        </p>

        <div className="flex items-center justify-between mb-4">
          <div className="flex -space-x-2">
            {project.members.slice(0, 4).map((member, idx) => (
              <Avatar key={idx} className="w-8 h-8 border-2 border-white">
                <AvatarImage src={member.avatar} />
                <AvatarFallback className="bg-gradient-to-br from-[#1E40AF] to-[#3B82F6] text-white text-xs">
                  {member.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
            ))}
            {project.memberCount > 4 && (
              <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-xs">
                +{project.memberCount - 4}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            <span>{project.memberCount}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
        <Button
          onClick={(e) => {
            e.stopPropagation();
            onViewTasks();
          }}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white gap-2"
          size="sm"
        >
          <ListTodo className="h-4 w-4" />
          View Tasks
        </Button>
        <Button
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          variant="outline"
          className="flex-1 gap-2"
          size="sm"
        >
          <UserCog className="h-4 w-4" />
          Manage Roles
        </Button>
      </div>

      {/* Hover tooltip */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/5 to-transparent h-20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </motion.div>
  );
}