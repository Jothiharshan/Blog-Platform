import React, { useState } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously 
} from "firebase/auth";
import { auth, createUserProfile } from "../lib/firebase";
import { LogIn, UserPlus, Sparkles, X, UserCheck } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        // Sign Up
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await createUserProfile(userCredential.user, username);
      } else {
        // Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        await createUserProfile(userCredential.user);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const userCredential = await signInAnonymously(auth);
      await createUserProfile(userCredential.user, `guest_${Math.floor(Math.random() * 10000)}`);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Anonymous sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-modal-overlay" className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div 
        id="auth-modal-content"
        className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md overflow-hidden relative"
      >
        {/* Close Button */}
        <button 
          id="auth-close-btn"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-50"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="p-6 pb-4 border-b border-slate-50 bg-slate-50/50">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <Sparkles size={18} />
            </div>
            <span className="font-mono text-xs text-indigo-600 tracking-wider uppercase font-semibold">
              Blogging Workspace
            </span>
          </div>
          <h2 className="text-xl font-sans font-semibold text-slate-800 tracking-tight">
            {isSignUp ? "Create your author account" : "Welcome back, writer"}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {isSignUp ? "Join a network of writers sharing ideas with the world." : "Sign in to manage your drafts, publish, and interact with posts."}
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div id="auth-error-alert" className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-lg font-medium leading-relaxed">
              {error}
            </div>
          )}

          {isSignUp && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Username (author handle)
              </label>
              <input
                id="auth-username-input"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. tech_enthusiast"
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-slate-800"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Email Address
            </label>
            <input
              id="auth-email-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="writer@example.com"
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-slate-800"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Password
            </label>
            <input
              id="auth-password-input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-slate-800"
            />
          </div>

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : isSignUp ? (
              <>
                <UserPlus size={16} />
                <span>Register & Create Profile</span>
              </>
            ) : (
              <>
                <LogIn size={16} />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Separator */}
        <div className="px-6 flex items-center justify-center gap-2 my-2">
          <div className="h-px bg-slate-100 flex-1"></div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">or</span>
          <div className="h-px bg-slate-100 flex-1"></div>
        </div>

        {/* Guest Action */}
        <div className="p-6 pt-2 space-y-4">
          <button
            id="auth-guest-btn"
            onClick={handleAnonymousSignIn}
            disabled={loading}
            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <UserCheck size={16} />
            <span>Try as Guest (Instant Access)</span>
          </button>

          {/* Toggle mode */}
          <div className="text-center text-xs text-slate-500">
            {isSignUp ? "Already have an account?" : "New to the platform?"}{" "}
            <button
              id="auth-toggle-mode-btn"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError(null);
              }}
              className="text-indigo-600 hover:underline font-semibold"
            >
              {isSignUp ? "Sign In instead" : "Create an Account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
