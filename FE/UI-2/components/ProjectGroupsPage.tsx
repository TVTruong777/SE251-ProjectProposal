import { useState } from 'react';
import { motion } from 'motion/react';
import { Header } from './Header';
import { ProjectCard } from './ProjectCard';
import { CreateProjectModal } from './CreateProjectModal';
import { Plus } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  memberCount: number;
  members: { name: string; avatar?: string }[];
}

interface ProjectGroupsPageProps {
  onSelectProject: (projectId: string) => void;
  onViewTasks: (projectId: string, projectName: string) => void;
  onLogout: () => void;
}

export function ProjectGroupsPage({ onSelectProject, onViewTasks, onLogout }: ProjectGroupsPageProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([
    {
      id: '1',
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website with modern design principles',
      color: '#1E40AF',
      memberCount: 8,
      members: [
        { name: 'Alice Johnson' },
        { name: 'Bob Smith' },
        { name: 'Carol White' },
        { name: 'David Brown' },
        { name: 'Eve Davis' },
      ],
    },
    {
      id: '2',
      name: 'Mobile App Development',
      description: 'Building a cross-platform mobile application for our services',
      color: '#3B82F6',
      memberCount: 5,
      members: [
        { name: 'Frank Miller' },
        { name: 'Grace Lee' },
        { name: 'Henry Wilson' },
        { name: 'Iris Chen' },
      ],
    },
    {
      id: '3',
      name: 'Marketing Campaign Q4',
      description: 'Plan and execute marketing initiatives for the fourth quarter',
      color: '#0EA5E9',
      memberCount: 6,
      members: [
        { name: 'Jack Taylor' },
        { name: 'Kate Anderson' },
        { name: 'Liam Martinez' },
      ],
    },
    {
      id: '4',
      name: 'AI Research Project',
      description: 'Exploring machine learning applications in our product ecosystem',
      color: '#0284C7',
      memberCount: 4,
      members: [
        { name: 'Maya Patel' },
        { name: 'Nathan Kim' },
        { name: 'Olivia Garcia' },
      ],
    },
    {
      id: '5',
      name: 'Customer Support Portal',
      description: 'Develop a self-service portal for customer inquiries and support',
      color: '#60A5FA',
      memberCount: 7,
      members: [
        { name: 'Paul Robinson' },
        { name: 'Quinn Davis' },
        { name: 'Rachel Moore' },
      ],
    },
    {
      id: '6',
      name: 'Cloud Migration',
      description: 'Migrate our infrastructure to cloud-based solutions for better scalability',
      color: '#2563EB',
      memberCount: 5,
      members: [
        { name: 'Sam Turner' },
        { name: 'Tina Clark' },
        { name: 'Uma Singh' },
      ],
    },
  ]);

  const handleCreateProject = (newProject: {
    name: string;
    description: string;
    color: string;
    invites: string[];
  }) => {
    const project: Project = {
      id: Date.now().toString(),
      name: newProject.name,
      description: newProject.description,
      color: newProject.color,
      memberCount: newProject.invites.length + 1,
      members: [
        { name: 'You' },
        ...newProject.invites.map((email) => ({ name: email })),
      ],
    };
    setProjects([project, ...projects]);
  };

  return (
    <div className="min-h-screen bg-[#F0F7FF]">
      <Header
        onCreateProject={() => setIsModalOpen(true)}
        onLogout={onLogout}
        userName="John Doe"
      />

      <div className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-4xl mb-2">Your Projects</h1>
          <p className="text-muted-foreground">
            Manage and collaborate on your team projects
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <ProjectCard
                project={project}
                onClick={() => onSelectProject(project.id)}
                onViewTasks={() => onViewTasks(project.id, project.name)}
              />
            </motion.div>
          ))}

          {/* Add New Project Card */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: projects.length * 0.1 }}
            whileHover={{ y: -8, scale: 1.02 }}
            onClick={() => setIsModalOpen(true)}
            className="bg-white border-2 border-dashed border-gray-300 rounded-2xl p-6 shadow-md hover:shadow-2xl hover:border-[#0EA5E9] transition-all min-h-[200px] flex flex-col items-center justify-center gap-3 group"
          >
            <div className="w-16 h-16 rounded-full bg-[#0EA5E9]/10 group-hover:bg-[#0EA5E9]/20 flex items-center justify-center transition-colors">
              <Plus className="w-8 h-8 text-[#0EA5E9]" />
            </div>
            <p>Create New Project</p>
          </motion.button>
        </div>
      </div>

      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}