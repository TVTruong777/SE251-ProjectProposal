import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { FolderKanban } from "lucide-react";

interface RegisterProps {
  onBack: () => void;
}

export default function Register({ onBack }: RegisterProps) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirm_password: "",
    full_name: "",
    job_title: "",
    phone: "",
    location: "",
    bio: ""
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Basic validation
    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/user/create_user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        // This catches 400, 422, or 500 errors from FastAPI
        throw new Error(data.detail || "Registration failed. Please try again.");
      }

      // Success!
      alert("Registration successful! You can now log in.");
      onBack(); // Send user back to Login page

    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 my-4">
        {/* Header - Matches Login style */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <FolderKanban className="w-10 h-10 text-white" />
          </div>
          <h1 className="mb-2 text-2xl font-bold tracking-tight">Create your account</h1>
          <p className="text-gray-600">
            Join TaskFlow to manage your projects and tasks efficiently
          </p>
        </div>

        {error && (
          <p className="text-red-600 text-sm mb-4 text-center">{error}</p>
        )}

        {/* Form Wrap */}
        <form onSubmit={handleRegister}>
            <div className="space-y-4 w-full max-w-sm mx-auto max-h-[45vh] overflow-y-auto pr-2 custom-scrollbar">

          {/* Full Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              name="full_name"
              placeholder="e.g. John Doe"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              placeholder="admin@taskflow.com"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Job Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Job Title
            </label>
            <input
              name="job_title"
              placeholder="e.g. Project Manager"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              name="phone"
              placeholder="+1 (555) 000-0000"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <input
              name="location"
              placeholder="e.g. New York, USA"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Bio
            </label>
            <textarea
              name="bio"
              placeholder="Briefly describe your role and experience..."
              onChange={handleChange}
              rows={2}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              name="confirm_password"
              onChange={handleChange}
              required
              className="block w-full px-3 py-2 border rounded-md text-gray-900 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 mt-6 w-full max-w-sm mx-auto">
          <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
            {isLoading ? "Creating Account..." : "Create Account"}
          </Button>

          <button
              type="button"
              onClick={onBack}
              className="w-full text-sm text-gray-600 hover:text-blue-600"
          >
            Already have an account? <span className="text-blue-600 font-medium">Log In</span>
          </button>
        </div>
        </form>
      </Card>
    </div>
  );
}