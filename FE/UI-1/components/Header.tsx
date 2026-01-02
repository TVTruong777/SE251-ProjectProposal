import { Button } from "./ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "./ui/avatar";
import { Plus, LogOut } from "lucide-react";
import hcmutLogo from "figma:asset/c4493714a68db50617c25669fe5a11d6528b80f2.png";

interface HeaderProps {
  onCreateProject?: () => void;
  onLogout?: () => void;
  userName?: string;
}

export function Header({
  onCreateProject,
  onLogout,
  userName = "User",
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-lg p-1.5 flex items-center justify-center border border-gray-100">
            <img
              src={hcmutLogo}
              alt="HCMUT Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-xl">Group Projects</span>
        </div>

        <div className="flex items-center gap-4">
          {onCreateProject && (
            <Button
              onClick={onCreateProject}
              className="gap-2 bg-[#0EA5E9] text-white hover:bg-[#0EA5E9]/90 shadow-lg"
            >
              <Plus className="w-4 h-4" />
              New Project
            </Button>
          )}

          <div className="flex items-center gap-3">
            <Avatar className="w-9 h-9">
              <AvatarImage src="" />
              <AvatarFallback className="bg-gradient-to-br from-[#1E40AF] to-[#3B82F6] text-white">
                {userName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            {onLogout && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onLogout}
                className="hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}