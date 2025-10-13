import { useState } from "react";
import { motion } from "motion/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Github, Mail, ArrowRight } from "lucide-react";

interface LoginRegisterProps {
  onSuccess: () => void;
}

export function LoginRegister({
  onSuccess,
}: LoginRegisterProps) {
  const [isLogin, setIsLogin] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSuccess();
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Brand & Illustration */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="hidden lg:flex lg:w-1/2 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
        }}
      >
        <div className="flex flex-col justify-center items-start p-16 z-10 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
          >
            <div className="flex items-center gap-2 mb-6">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-2xl">
                N
              </div>
              <span className="text-white text-2xl">
                ProjectName
              </span>
            </div>
            <h1 className="text-white text-5xl mb-6 leading-tight">
              Collaborate
              <br />
              more effectively
            </h1>
            <p className="text-white/80 text-xl max-w-md">
              Smart project management, seamless teamwork,
              achieve goals faster.
            </p>
          </motion.div>
        </div>
      </motion.div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xl"
              style={{
                background:
                  "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
              }}
            >
              N
            </div>
            <span className="text-2xl">ProjectName</span>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg">
            <div className="mb-8">
              <h2 className="mb-2">
                {isLogin
                  ? "Welcome back"
                  : "Create new account"}
              </h2>
              <p className="text-muted-foreground">
                {isLogin
                  ? "Sign in to continue working"
                  : "Start your collaboration journey"}
              </p>
            </div>

            {/* Social login */}
            <div className="space-y-3 mb-6">
              <Button
                variant="outline"
                className="w-full h-12 hover:bg-accent/10 transition-all duration-300"
              >
                <Mail className="w-5 h-5 mr-2" />
                Continue with Google
              </Button>
              <Button
                variant="outline"
                className="w-full h-12 hover:bg-accent/10 transition-all duration-300"
              >
                <Github className="w-5 h-5 mr-2" />
                Continue with GitHub
              </Button>
            </div>

            <div className="relative mb-6">
              <Separator />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2 text-muted-foreground text-sm">
                or
              </span>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    placeholder="John Doe"
                    className="h-12 bg-input-background border-border/50 focus:border-primary transition-colors"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="h-12 bg-input-background border-border/50 focus:border-primary transition-colors"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="h-12 bg-input-background border-border/50 focus:border-primary transition-colors"
                />
              </div>

              {isLogin && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    className="text-sm text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-12 group"
                style={{
                  background:
                    "linear-gradient(135deg, #5B8DEF 0%, #B389FF 100%)",
                }}
              >
                <span className="flex items-center justify-center gap-2">
                  {isLogin ? "Sign in" : "Sign up"}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {isLogin ? (
                  <>
                    Don't have an account?{" "}
                    <span className="text-primary">
                      Sign up now
                    </span>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <span className="text-primary">
                      Sign in
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}