import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { Role } from "../types";
import { Pill, ShieldCheck, User, Store } from "lucide-react";
import { motion } from "motion/react";

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      await login(username, password);
      // We don't know the role yet, so we'll check the user from context after login
      // But since useAuth state update might not be immediate for the navigate, 
      // we'll rely on the fact that the next render will handle it, 
      // or we can fetch the user from the login response if we modified login to return it.
      // For now, let's just navigate to dashboard and let the ProtectedRoute handle it.
      navigate("/dashboard");
    } catch (err) {
      setError("Invalid username or password");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#151619] flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-12">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center justify-center w-20 h-20 bg-[#00FF00]/10 rounded-3xl mb-6"
          >
            <Pill className="text-[#00FF00]" size={40} />
          </motion.div>
          <h1 className="text-3xl font-bold text-white tracking-tight">PHARMAFLOW</h1>
          <p className="text-white/50 mt-2">Sign in to access the inventory system</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/50 rounded-xl text-rose-500 text-sm font-medium">
              {error}
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-bold text-white/50 uppercase tracking-widest">Username</label>
            <input 
              required
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 focus:border-[#00FF00]/50 rounded-xl text-white outline-none transition-all"
              placeholder="Enter your username"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-white/50 uppercase tracking-widest">Password</label>
            <input 
              required
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 focus:border-[#00FF00]/50 rounded-xl text-white outline-none transition-all"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-[#00FF00] text-black font-bold rounded-xl hover:bg-[#00DD00] transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-white/30 text-[10px] mt-8 uppercase tracking-widest">
          Authorized Personnel Only
        </p>
      </div>
    </div>
  );
};

