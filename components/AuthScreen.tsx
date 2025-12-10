
import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, CheckCircle, Github, Chrome, AlertCircle } from 'lucide-react';
import { AuthMode } from '../types';

interface AuthScreenProps {
  onLogin: (name: string, email: string) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<AuthMode>(AuthMode.LOGIN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    // Simulate API Call
    setTimeout(() => {
      if (mode === AuthMode.LOGIN) {
        if (email && password) {
             // Mock Login
             onLogin("Utilizator Test", email);
        } else {
             setError("Invalid credentials");
             setIsLoading(false);
        }
      } else if (mode === AuthMode.REGISTER) {
        if (email && password && name) {
            onLogin(name, email);
        } else {
             setError("Please fill all fields");
             setIsLoading(false);
        }
      } else {
         // Forgot Pass
         setIsLoading(false);
         alert("Password reset link sent to " + email);
         setMode(AuthMode.LOGIN);
      }
    }, 1500);
  };

  return (
    <div className="min-h-screen w-full bg-[#09090b] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10 animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
             <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg"></div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
            {mode === AuthMode.LOGIN && "Welcome back"}
            {mode === AuthMode.REGISTER && "Create an account"}
            {mode === AuthMode.FORGOT_PASSWORD && "Reset Password"}
          </h1>
          <p className="text-zinc-500">
             {mode === AuthMode.LOGIN && "Enter your credentials to access your workspace."}
             {mode === AuthMode.REGISTER && "Join Uilder to start building your second brain."}
             {mode === AuthMode.FORGOT_PASSWORD && "Enter your email to receive reset instructions."}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {mode === AuthMode.REGISTER && (
            <div className="space-y-1.5 animate-in slide-in-from-bottom-2">
              <label className="text-xs font-medium text-zinc-400 ml-1">Full Name</label>
              <div className="relative group">
                <User size={18} className="absolute left-3 top-3 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#18181b] border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-zinc-200 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder-zinc-600"
                  placeholder="John Doe"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
             <label className="text-xs font-medium text-zinc-400 ml-1">Email Address</label>
             <div className="relative group">
                <Mail size={18} className="absolute left-3 top-3 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#18181b] border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-zinc-200 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder-zinc-600"
                  placeholder="name@example.com"
                />
             </div>
          </div>

          {mode !== AuthMode.FORGOT_PASSWORD && (
             <div className="space-y-1.5 animate-in slide-in-from-bottom-2">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-medium text-zinc-400 ml-1">Password</label>
                    {mode === AuthMode.LOGIN && (
                        <span 
                            onClick={() => setMode(AuthMode.FORGOT_PASSWORD)} 
                            className="text-xs text-blue-500 hover:text-blue-400 cursor-pointer"
                        >
                            Forgot?
                        </span>
                    )}
                </div>
                <div className="relative group">
                    <Lock size={18} className="absolute left-3 top-3 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                    <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#18181b] border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-zinc-200 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder-zinc-600"
                    placeholder="••••••••"
                    />
                </div>
            </div>
          )}

          {error && (
              <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                  <AlertCircle size={14} />
                  {error}
              </div>
          )}

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] active:scale-[0.98] flex items-center justify-center gap-2 mt-4"
          >
            {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
                <>
                    {mode === AuthMode.LOGIN && "Sign In"}
                    {mode === AuthMode.REGISTER && "Create Account"}
                    {mode === AuthMode.FORGOT_PASSWORD && "Send Reset Link"}
                    <ArrowRight size={16} />
                </>
            )}
          </button>
        </form>

        {/* Social Auth */}
        {mode !== AuthMode.FORGOT_PASSWORD && (
            <div className="mt-8">
                <div className="relative flex items-center justify-center mb-6">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-800"></div></div>
                    <span className="relative bg-[#09090b] px-3 text-xs text-zinc-500 uppercase tracking-wider">Or continue with</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <button className="flex items-center justify-center gap-2 bg-[#18181b] border border-zinc-800 hover:bg-[#202023] text-zinc-300 py-2.5 rounded-xl transition-colors">
                        <Chrome size={18} />
                        <span className="text-sm font-medium">Google</span>
                    </button>
                    <button className="flex items-center justify-center gap-2 bg-[#18181b] border border-zinc-800 hover:bg-[#202023] text-zinc-300 py-2.5 rounded-xl transition-colors">
                        <Github size={18} />
                        <span className="text-sm font-medium">GitHub</span>
                    </button>
                </div>
            </div>
        )}

        {/* Toggle Mode */}
        <div className="mt-8 text-center">
            <p className="text-sm text-zinc-400">
                {mode === AuthMode.LOGIN ? "Don't have an account? " : mode === AuthMode.REGISTER ? "Already have an account? " : "Remembered your password? "}
                <button 
                    onClick={() => setMode(mode === AuthMode.LOGIN ? AuthMode.REGISTER : AuthMode.LOGIN)}
                    className="text-blue-500 hover:text-blue-400 font-medium hover:underline"
                >
                    {mode === AuthMode.LOGIN ? "Sign Up" : "Sign In"}
                </button>
            </p>
        </div>

      </div>
    </div>
  );
};

export default AuthScreen;
