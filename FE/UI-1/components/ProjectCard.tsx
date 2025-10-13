import { motion } from 'motion/react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Users, MoreVertical } from 'lucide-react';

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
}

export function ProjectCard({ project, onClick }: ProjectCardProps) {
  return (
    <motion.div
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.3 }}
      onClick={onClick}
      className="bg-white rounded-2xl p-6 shadow-md hover:shadow-2xl cursor-pointer relative overflow-hidden group"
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
        <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded-lg">
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      <h3 className="mb-2">{project.name}</h3>
      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
        {project.description}
      </p>

      <div className="flex items-center justify-between">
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

      {/* Hover tooltip */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/5 to-transparent h-20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </motion.div>
  );
}
