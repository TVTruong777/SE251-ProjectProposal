import { useState } from "react";
import { LoginRegister } from "./components/LoginRegister";
import { ProjectGroups } from "./components/ProjectGroups";
import { AssignRoles } from "./components/AssignRoles";

type Screen = "login" | "projects" | "roles";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("login");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  const handleLoginSuccess = () => {
    setCurrentScreen("projects");
  };

  const handleSelectGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    setCurrentScreen("roles");
  };

  const handleBackToProjects = () => {
    setCurrentScreen("projects");
    setSelectedGroupId(null);
  };

  return (
    <div className="size-full">
      {currentScreen === "login" && (
        <LoginRegister onSuccess={handleLoginSuccess} />
      )}
      {currentScreen === "projects" && (
        <ProjectGroups onSelectGroup={handleSelectGroup} />
      )}
      {currentScreen === "roles" && <AssignRoles onBack={handleBackToProjects} />}
    </div>
  );
}
