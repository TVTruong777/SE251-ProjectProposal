import { useState } from 'react';
import { motion } from 'motion/react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Header } from './Header';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { ArrowLeft, Shield, Edit, Eye, GripVertical, Save } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Member {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'editor' | 'viewer';
}

interface AssignRolesPageProps {
  onBack: () => void;
}

const roleInfo = {
  admin: {
    label: 'Admin',
    color: '#1E40AF',
    icon: Shield,
    permissions: [
      'Full project access',
      'Manage team members',
      'Delete project',
      'Change project settings',
      'Assign roles',
    ],
  },
  editor: {
    label: 'Editor',
    color: '#3B82F6',
    icon: Edit,
    permissions: [
      'Edit project content',
      'Create and delete tasks',
      'Comment on tasks',
      'Upload files',
    ],
  },
  viewer: {
    label: 'Viewer',
    color: '#0EA5E9',
    icon: Eye,
    permissions: [
      'View project content',
      'Comment on tasks',
      'Download files',
    ],
  },
};

const ItemType = 'MEMBER';

function DraggableMember({ member, onDrop }: { member: Member; onDrop: (id: string, newRole: string) => void }) {
  const [{ isDragging }, drag] = useDrag({
    type: ItemType,
    item: { id: member.id, currentRole: member.role },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  return (
    <div
      ref={drag}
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
      </div>
    </div>
  );
}

function RoleColumn({
  role,
  members,
  onDrop,
}: {
  role: 'admin' | 'editor' | 'viewer';
  members: Member[];
  onDrop: (id: string, newRole: string) => void;
}) {
  const [{ isOver }, drop] = useDrop({
    accept: ItemType,
    drop: (item: { id: string; currentRole: string }) => {
      if (item.currentRole !== role) {
        onDrop(item.id, role);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const RoleIcon = roleInfo[role].icon;

  return (
    <div
      ref={drop}
      className={`flex-1 bg-white rounded-2xl p-6 transition-all ${
        isOver ? 'ring-4 ring-opacity-50 scale-[1.02]' : ''
      }`}
      style={{
        borderTop: `4px solid ${roleInfo[role].color}`,
        ...(isOver && { ringColor: roleInfo[role].color }),
      }}
    >
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${roleInfo[role].color}20` }}
        >
          <RoleIcon className="w-5 h-5" style={{ color: roleInfo[role].color }} />
        </div>
        <div>
          <h3>{roleInfo[role].label}</h3>
          <p className="text-sm text-muted-foreground">{members.length} members</p>
        </div>
      </div>

      <div className="space-y-3">
        {members.map((member) => (
          <DraggableMember key={member.id} member={member} onDrop={onDrop} />
        ))}
        {members.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            Drag members here
          </div>
        )}
      </div>
    </div>
  );
}

export function AssignRolesPage({ onBack }: AssignRolesPageProps) {
  const [selectedRole, setSelectedRole] = useState<'admin' | 'editor' | 'viewer'>('admin');
  const [members, setMembers] = useState<Member[]>([
    {
      id: '1',
      name: 'Alice Johnson',
      email: 'alice@hcmut.edu.vn',
      role: 'admin',
    },
    {
      id: '2',
      name: 'Bob Smith',
      email: 'bob@hcmut.edu.vn',
      role: 'admin',
    },
    {
      id: '3',
      name: 'Carol White',
      email: 'carol@hcmut.edu.vn',
      role: 'editor',
    },
    {
      id: '4',
      name: 'David Brown',
      email: 'david@hcmut.edu.vn',
      role: 'editor',
    },
    {
      id: '5',
      name: 'Eve Davis',
      email: 'eve@hcmut.edu.vn',
      role: 'editor',
    },
    {
      id: '6',
      name: 'Frank Miller',
      email: 'frank@hcmut.edu.vn',
      role: 'viewer',
    },
    {
      id: '7',
      name: 'Grace Lee',
      email: 'grace@hcmut.edu.vn',
      role: 'viewer',
    },
    {
      id: '8',
      name: 'Henry Wilson',
      email: 'henry@hcmut.edu.vn',
      role: 'viewer',
    },
  ]);

  const handleRoleChange = (memberId: string, newRole: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId ? { ...m, role: newRole as 'admin' | 'editor' | 'viewer' } : m
      )
    );
    toast.success('Role updated successfully', {
      description: 'Member role has been changed',
    });
  };

  const handleSave = () => {
    toast.success('Changes saved!', {
      description: 'All role assignments have been saved successfully',
    });
  };

  const adminMembers = members.filter((m) => m.role === 'admin');
  const editorMembers = members.filter((m) => m.role === 'editor');
  const viewerMembers = members.filter((m) => m.role === 'viewer');

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-[#F0F7FF]">
        <Header userName="John Doe" />

        <div className="max-w-7xl mx-auto px-6 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <Button
              variant="ghost"
              onClick={onBack}
              className="mb-4 -ml-2"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Projects
            </Button>
            
            <h1 className="text-4xl mb-2">Assign Team Roles</h1>
            <p className="text-muted-foreground">
              Drag and drop members between roles to manage permissions
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Role Columns */}
            <div className="lg:col-span-3 flex flex-col lg:flex-row gap-6">
              <RoleColumn
                role="admin"
                members={adminMembers}
                onDrop={handleRoleChange}
              />
              <RoleColumn
                role="editor"
                members={editorMembers}
                onDrop={handleRoleChange}
              />
              <RoleColumn
                role="viewer"
                members={viewerMembers}
                onDrop={handleRoleChange}
              />
            </div>

            {/* Permission Details Sidebar */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white rounded-2xl p-6 shadow-md h-fit sticky top-24"
            >
              <h3 className="mb-4">Role Permissions</h3>
              
              <div className="space-y-3 mb-6">
                {(['admin', 'editor', 'viewer'] as const).map((role) => {
                  const RoleIcon = roleInfo[role].icon;
                  return (
                    <button
                      key={role}
                      onClick={() => setSelectedRole(role)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                        selectedRole === role
                          ? 'bg-opacity-10 shadow-md'
                          : 'hover:bg-gray-50'
                      }`}
                      style={{
                        backgroundColor:
                          selectedRole === role
                            ? `${roleInfo[role].color}20`
                            : undefined,
                      }}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: roleInfo[role].color }}
                      >
                        <RoleIcon className="w-4 h-4 text-white" />
                      </div>
                      <span>{roleInfo[role].label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t pt-4">
                <p className="text-sm mb-3">
                  {roleInfo[selectedRole].label} can:
                </p>
                <ul className="space-y-2">
                  {roleInfo[selectedRole].permissions.map((permission, idx) => (
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="flex items-start gap-2 text-sm"
                    >
                      <div
                        className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                        style={{ backgroundColor: roleInfo[selectedRole].color }}
                      />
                      <span>{permission}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </div>

          {/* Save Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-8 flex justify-end"
          >
            <Button
              onClick={handleSave}
              className="gap-2 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] shadow-lg hover:shadow-xl"
              size="lg"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </motion.div>
        </div>
      </div>
    </DndProvider>
  );
}
