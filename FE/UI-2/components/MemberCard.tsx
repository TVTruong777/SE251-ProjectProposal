import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { GripVertical } from 'lucide-react';

interface MemberCardProps {
  member: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    role: 'admin' | 'editor' | 'viewer';
  };
  isDragging?: boolean;
}

const roleColors = {
  admin: 'bg-[#1E40AF] text-white',
  editor: 'bg-[#3B82F6] text-white',
  viewer: 'bg-[#0EA5E9] text-white',
};

const roleLabels = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

export function MemberCard({ member, isDragging }: MemberCardProps) {
  return (
    <div
      className={`bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-move ${
        isDragging ? 'opacity-50 rotate-2' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <GripVertical className="w-4 h-4 text-gray-400" />
        
        <Avatar className="w-10 h-10">
          <AvatarImage src={member.avatar} />
          <AvatarFallback className="bg-gradient-to-br from-[#1E40AF] to-[#3B82F6] text-white">
            {member.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <p className="truncate">{member.name}</p>
          <p className="text-sm text-muted-foreground truncate">{member.email}</p>
        </div>

        <Badge className={`${roleColors[member.role]} border-0`}>
          {roleLabels[member.role]}
        </Badge>
      </div>
    </div>
  );
}
