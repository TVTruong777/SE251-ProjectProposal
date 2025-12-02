import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { FolderKanban } from "lucide-react";

interface LoginProps {
  onLogin: (User: {
    name: string;
    email: string;
    avatar?: string;
    phone?: string;
    location?: string;
    jobTitle?: string;
    bio?: string;
    joinDate?: string;
  }) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleEmailPasswordLogin = async () => {
    try {
      const authHeader = "Basic " + btoa(`${email}:${password}`);

      const response = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });

      if (!response.ok) throw new Error("Invalid email or password");

      const data = await response.json();

      // backend returns: message, email, username
      onLogin({
        name: data.username, // frontend requires name
        email: data.email,
      });
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <FolderKanban className="w-10 h-10 text-white" />
          </div>
          <h1 className="mb-2">Welcome to TaskFlow</h1>
          <p className="text-gray-600">
            Manage your projects and tasks efficiently
            Email Address: admin@taskflow.com
            password: admin123
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <p className="text-red-600 text-sm mb-4 text-center">{error}</p>
        )}

        <div className="space-y-4 w-full max-w-sm mx-auto">
          {/* Email input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="block w-full px-3 py-2 border rounded-md"
            />
          </div>

          {/* Password input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="block w-full px-3 py-2 border rounded-md"
            />
          </div>

          {/* Login Button */}
          <Button
            onClick={handleEmailPasswordLogin}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            Log In
          </Button>
        </div>
      </Card>
    </div>
  );
}
