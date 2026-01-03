import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { X } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (project: {
    name: string;
    description: string;
    color: string;
    invites: string[];
  }) => void;
}

const themeColors = [
  '#1E40AF', // Deep Blue
  '#3B82F6', // Blue
  '#0EA5E9', // Sky Blue
  '#10B981', // Emerald Green
  '#059669', // Green
  '#14B8A6', // Teal
  '#F59E0B', // Amber
  '#F97316', // Orange
  '#EF4444', // Red
  '#EC4899', // Pink
  '#A855F7', // Purple
  '#8B5CF6', // Violet
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#22C55E', // Light Green
];

export function CreateProjectModal({
  isOpen,
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColor, setSelectedColor] = useState(themeColors[0]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invites, setInvites] = useState<string[]>([]);

  const handleAddInvite = () => {
    if (inviteEmail && inviteEmail.includes('@') && !invites.includes(inviteEmail)) {
      setInvites([...invites, inviteEmail]);
      setInviteEmail('');
    }
  };

  const handleRemoveInvite = (email: string) => {
    setInvites(invites.filter((e) => e !== email));
  };

  const handleCreate = () => {
    if (name.trim()) {
      onCreate({
        name,
        description,
        color: selectedColor,
        invites,
      });
      // Reset form
      setName('');
      setDescription('');
      setSelectedColor(themeColors[0]);
      setInvites([]);
      setInviteEmail('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Project Group</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Project Name</Label>
            <Input
              id="project-name"
              placeholder="My Awesome Project"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-[#F0F7FF] border-0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              placeholder="What is this project about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-[#F0F7FF] border-0 resize-none"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Theme Color</Label>
            <div className="flex gap-2 flex-wrap">
              {themeColors.map((color) => (
                <motion.button
                  key={color}
                  type="button"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedColor(color)}
                  className="w-10 h-10 rounded-lg relative"
                  style={{ backgroundColor: color }}
                >
                  {selectedColor === color && (
                    <motion.div
                      layoutId="selected-color"
                      className="absolute inset-0 rounded-lg border-3 border-white shadow-lg"
                    />
                  )}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="invite-email">Invite Members</Label>
            <div className="flex gap-2">
              <Input
                id="invite-email"
                type="email"
                placeholder="email@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddInvite())}
                className="bg-[#F0F7FF] border-0"
              />
              <Button
                type="button"
                onClick={handleAddInvite}
                variant="outline"
              >
                Add
              </Button>
            </div>
            
            <AnimatePresence>
              {invites.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2 mt-3"
                >
                  {invites.map((email) => (
                    <motion.div
                      key={email}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="flex items-center justify-between bg-[#F0F7FF] rounded-lg px-3 py-2"
                    >
                      <span className="text-sm">{email}</span>
                      <button
                        onClick={() => handleRemoveInvite(email)}
                        className="text-muted-foreground hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={!name.trim()}
            className="flex-1 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6]"
          >
            Create Project
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
