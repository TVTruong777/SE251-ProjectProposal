import { useState, useEffect } from "react";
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
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  // Load saved credentials if user previously agreed to remember password
  useEffect(() => {
    try {
      const saved = localStorage.getItem('savedCredentials');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.email) setEmail(parsed.email);
        if (parsed?.password) setPassword(parsed.password);
      }
    } catch (e) {
      // ignore parse errors
    }
  }, []);

  if (showRegister) {
    return <Register onBack={() => setShowRegister(false)} />;
  }

  if (showForgot) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-6 w-full max-w-md">
          <h2 className="text-lg font-semibold mb-4">Forgot Password</h2>
          <p className="text-sm text-gray-600 mb-4">Enter your email to receive a reset token (dev mode: token returned in response)</p>
          <input value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} className="w-full px-3 py-2 border rounded mb-3" placeholder="you@example.com" />
          <div className="flex gap-2">
            <Button onClick={async () => {
              try {
                const res = await fetch('/api/auth/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: forgotEmail }) });
                const data = await res.json();
                if (res.ok) {
                  alert('If that email exists, a reset token was generated. (Dev token shown in response)');
                  setResetToken(data.reset_token || data.resetToken || '');
                } else {
                  alert(data.detail || 'Failed to request reset');
                }
              } catch (e) { console.error(e); alert('Request failed'); }
            }}>Request Reset</Button>
            <Button variant="outline" onClick={() => setShowForgot(false)}>Back</Button>
          </div>

          <div className="mt-4">
            <Label htmlFor="token">Reset Token (paste here)</Label>
            <input id="token" value={resetToken} onChange={(e) => setResetToken(e.target.value)} className="w-full px-3 py-2 border rounded mt-1" />
            <Label htmlFor="newpass" className="mt-2">New Password</Label>
            <input id="newpass" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 border rounded mt-1" />
            <div className="flex gap-2 mt-3">
              <Button onClick={async () => {
                try {
                  const res = await fetch('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: resetToken, new_password: newPassword }) });
                  const data = await res.json();
                  if (res.ok) {
                    alert('Password reset. You can now login with new password.');
                    setShowForgot(false);
                  } else {
                    alert(data.detail || 'Reset failed');
                  }
                } catch (e) { console.error(e); alert('Reset request failed'); }
              }}>Reset Password</Button>
              <Button variant="outline" onClick={() => { setResetToken(''); setNewPassword(''); }}>Clear</Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const handleEmailPasswordLogin = async (e?: any) => {
    if (e && e.preventDefault) e.preventDefault();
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

      // If the user hasn't previously saved credentials, ask whether to save now
      try {
        const existing = localStorage.getItem('savedCredentials');
        if (!existing) {
          const shouldSave = window.confirm('Save password on this device for quicker login?');
          if (shouldSave) {
            localStorage.setItem('savedCredentials', JSON.stringify({ email, password }));
          }
        }
      } catch (e) {}

      onLogin({
        name: data.username,
        email: data.email,
      });
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <Card className="grid grid-cols-1 lg:grid-cols-2 overflow-hidden rounded-2xl p-0 fade-in">
          {/* Left: Illustration / Marketing */}
          <div className="hidden lg:flex flex-col justify-center items-start p-10 bg-gradient-to-br from-blue-600 to-purple-600 text-white relative">
            <div className="absolute -right-16 -top-12 w-40 h-40 bg-white/6 rounded-full blur-3xl" />
            <div className="absolute -left-12 bottom-6 w-56 h-56 bg-white/4 rounded-full rotate-12" />

            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 rounded-3xl mb-6">
              <FolderKanban className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-semibold mb-3">Welcome to TaskFlow</h2>
            <p className="text-white/90 mb-6 max-w-sm">
              Manage your projects and tasks with an easy-to-use interface
              built for students. Collaborate, track progress, and finish coursework faster.
            </p>

            <div className="flex items-center gap-3 mt-4">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">👩‍🎓</div>
              <div>
                <div className="text-sm font-medium">Student-ready templates</div>
                <div className="text-xs text-white/80">Organize group projects and tasks</div>
              </div>
            </div>
          </div>

          {/* Right: Form */}
          <div className="p-8 lg:p-10 bg-white">
            <div className="mb-6 text-center lg:text-left">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl mb-3">
                <FolderKanban className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-semibold">Welcome back</h1>
              <p className="text-gray-600 mt-2">
                Manage your projects and tasks efficiently
              </p>
            </div>

            {/* Error Display */}
            {error && (
              <p className="text-red-600 text-sm mb-4 text-center lg:text-left">{error}</p>
            )}

              <form onSubmit={handleEmailPasswordLogin} className="space-y-4 w-full max-w-md mx-auto">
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
                  className="block w-full px-3 py-3 border rounded-lg focus:ring-2 focus:ring-blue-200"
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
                  className="block w-full px-3 py-3 border rounded-lg focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Login Button */}
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-3 rounded-lg shadow-sm"
              >
                Log In
              </Button>

              <div className="mt-4 text-center">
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
              </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
