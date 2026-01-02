import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { FolderKanban } from "lucide-react";
import Register from "./Register";

interface LoginProps {
  onLogin: (User: {
    name: string;
    email: string;
    avatar_url?: string;
    phone?: string;
    location?: string;
    job_title?: string;
    bio?: string;
    join_date?: string;
  }) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showRegister, setShowRegister] = useState(false);

  if (showRegister) {
    return <Register onBack={() => setShowRegister(false)} />;
  }

  const handleEmailPasswordLogin = async () => {
    try {

      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });

      if (!response.ok) throw new Error("Invalid email or password");

      const data = await response.json();

      // Validate backend response before storing/use
      const validString = (s: any) => typeof s === 'string' && s.trim() !== '' && s !== 'undefined';
      if (!data || !validString(data.email) || !validString(data.username)) {
        throw new Error('Invalid login response from server');
      }

      // backend returns: message, email, username
      localStorage.setItem('userEmail', data.email);
      localStorage.setItem('userName', data.username);
      onLogin({
        name: data.username,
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
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{" "}
              <button
                onClick={() => setShowRegister(true)}
                className="text-blue-600 hover:underline font-medium"
              >
                Register here
              </button>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
