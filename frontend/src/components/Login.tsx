import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { FolderKanban } from "lucide-react";

interface LoginProps {
  onLogin: (user: {
    name: string;
    email: string;
    avatar: string;
  }) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const handleEmailPasswordLogin = () => {
    // Mock Google login - in production, this would use Supabase Auth with Google OAuth
    const mockUser = {
      name: "Nguyễn Thị Bông",
      email: "bongbóng",
      avatar:
        "https://fptshop.com.vn/tin-tuc/thu-thuat/cheems-meme-170773",
    };

    // Simulate login delay
    setTimeout(() => {
      onLogin(mockUser);
    }, 500);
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
          </p>
        </div>

        <div className="space-y-4">
<div className="space-y-4 w-full max-w-sm mx-auto">

  {/* Email Input Field */}
  <div>
    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
      Email Address
    </label>
    <input
      id="email"
      name="email"
      type="email"
      required
      className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
      placeholder="you@example.com"
      // Add value and onChange handlers here for state management (e.g., value={email} onChange={handleEmailChange})
    />
  </div>

  {/* Password Input Field */}
  <div>
    <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
      Password
    </label>
    <input
      id="password"
      name="password"
      type="password"
      required
      className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
      placeholder="Enter your password"
      // Add value and onChange handlers here for state management (e.g., value={password} onChange={handlePasswordChange})
    />
  </div>

  {/* The 'Log In' Button (from the previous request) */}
  <div className="pt-2"> {/* Added some top padding for separation */}
    <Button
      onClick={handleEmailPasswordLogin}
      className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md"
      size="lg"
    >
      Log In
    </Button>
  </div>
</div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>
            By continuing, you agree to our Terms of Service and
            Privacy Policy
          </p>
        </div>

        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> This is a demo application.
            In production, Google sign-in would be handled
            securely through Supabase authentication.
          </p>
        </div>
      </Card>
    </div>
  );
}