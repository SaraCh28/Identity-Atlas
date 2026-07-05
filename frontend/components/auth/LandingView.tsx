"use client";

import { useState } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { Compass, Loader2, Mail, Lock, User as UserIcon, Sparkles } from "lucide-react";

type Tab = "guest" | "signin" | "signup";

export function LandingView() {
  const { loginGuest, login, register, loginGoogle } = useAtlasStore();
  const [activeTab, setActiveTab] = useState<Tab>("guest");
  
  // Guest Form State
  const [guestUsername, setGuestUsername] = useState("");
  
  // Email Auth Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  
  // Status States
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  // Mock Google Accounts
  const mockGoogleAccounts = [
    { name: "Sara Universe", email: "sara.universe@gmail.com", avatar: "S" },
    { name: "Cosmic Voyager", email: "voyager.cosmic@gmail.com", avatar: "V" },
    { name: "Aesthetic Critic", email: "critic.aesthetic@gmail.com", avatar: "C" }
  ];

  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestUsername.trim()) return;
    setLoading(true);
    setErrorMessage("");
    try {
      await loginGuest(guestUsername.trim());
    } catch (err: any) {
      setErrorMessage(err.response?.data?.detail || "Failed to sign in as guest.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    try {
      if (activeTab === "signin") {
        await login(email, password);
      } else {
        await register(email, password, name);
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 
        `Failed to ${activeTab === "signin" ? "sign in" : "create account"}. Check credentials.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSelect = async (account: typeof mockGoogleAccounts[0]) => {
    setLoading(true);
    setErrorMessage("");
    setShowGoogleModal(false);
    try {
      // Simulate Google ID based on email prefix hash
      const mockGoogleId = `google_oauth_${account.email.split("@")[0]}`;
      await loginGoogle(account.email, account.name, mockGoogleId);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.detail || "Google authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-zinc-100 flex flex-col justify-center items-center px-4 relative overflow-hidden font-sans">
      
      {/* Premium ambient nebula lights */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-gold-900/10 blur-3xl pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-purple-950/5 blur-3xl pointer-events-none" />

      {/* Auth Box */}
      <div className="max-w-md w-full glass-panel border-gold-500/15 rounded-3xl p-8 relative shadow-2xl z-10 transition-all duration-300">
        
        {/* Logo and Tagline */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl border border-gold-500/30 bg-gold-950/20 flex items-center justify-center text-gold-400 mb-4 shadow-lg shadow-gold-950/50 animate-pulse-slow">
            <Compass className="w-7 h-7" />
          </div>
          <h2 className="text-3xl font-display font-black tracking-widest uppercase text-white">
            Identity <span className="gold-gradient-text">Atlas</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-2 leading-relaxed max-w-xs font-light">
            Map your music, anime, and cinema tastes into an interactive 3D WebGL constellation.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="grid grid-cols-3 gap-1 bg-black/50 border border-white/5 p-1 rounded-xl mb-6 text-xs">
          <button
            onClick={() => { setActiveTab("guest"); setErrorMessage(""); }}
            className={`py-2 px-1 rounded-lg font-display font-medium tracking-wider uppercase transition-all cursor-pointer ${
              activeTab === "guest" 
                ? "bg-gold-500 text-black shadow-md font-semibold" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Guest
          </button>
          <button
            onClick={() => { setActiveTab("signin"); setErrorMessage(""); }}
            className={`py-2 px-1 rounded-lg font-display font-medium tracking-wider uppercase transition-all cursor-pointer ${
              activeTab === "signin" 
                ? "bg-gold-500 text-black shadow-md font-semibold" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setActiveTab("signup"); setErrorMessage(""); }}
            className={`py-2 px-1 rounded-lg font-display font-medium tracking-wider uppercase transition-all cursor-pointer ${
              activeTab === "signup" 
                ? "bg-gold-500 text-black shadow-md font-semibold" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Sign Up
          </button>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-xs rounded-xl text-center">
            {errorMessage}
          </div>
        )}

        {/* Guest Tab Content */}
        {activeTab === "guest" && (
          <form onSubmit={handleGuestSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] text-gold-400 font-display font-semibold uppercase tracking-widest block">
                Choose a Profile Handle
              </label>
              <input
                type="text"
                required
                value={guestUsername}
                onChange={(e) => setGuestUsername(e.target.value)}
                placeholder="e.g. sara, voyager, guest"
                className="w-full bg-black/40 border border-white/5 focus:border-gold-500/40 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all focus:bg-black/60 focus:ring-1 focus:ring-gold-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !guestUsername.trim()}
              className="w-full h-11 bg-gold-500 hover:bg-gold-400 disabled:bg-gold-800 disabled:opacity-40 text-black font-display font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-gold-500/10 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Initialize Guest Cosmos"
              )}
            </button>
          </form>
        )}

        {/* Email Sign In / Sign Up Form */}
        {activeTab !== "guest" && (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {activeTab === "signup" && (
              <div className="space-y-1.5">
                <label className="text-[10px] text-gold-400 font-display font-semibold uppercase tracking-widest block">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-black/40 border border-white/5 focus:border-gold-500/40 rounded-xl pl-11 pr-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all focus:bg-black/60"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] text-gold-400 font-display font-semibold uppercase tracking-widest block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-black/40 border border-white/5 focus:border-gold-500/40 rounded-xl pl-11 pr-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all focus:bg-black/60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-gold-400 font-display font-semibold uppercase tracking-widest block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/40 border border-white/5 focus:border-gold-500/40 rounded-xl pl-11 pr-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all focus:bg-black/60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim() || !password.trim() || (activeTab === "signup" && !name.trim())}
              className="w-full h-11 bg-gold-500 hover:bg-gold-400 disabled:bg-gold-800 disabled:opacity-40 text-black font-display font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-gold-500/10 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : activeTab === "signin" ? (
                "Authorize & Login"
              ) : (
                "Create Profile & Initialize"
              )}
            </button>
          </form>
        )}

        {/* Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/5" />
          </div>
          <span className="relative px-3 bg-[#0a0a0ad9] text-[9px] text-zinc-500 uppercase tracking-widest font-mono">
            Or Connected Identity
          </span>
        </div>

        {/* Google Mock OAuth Button */}
        <button
          onClick={() => setShowGoogleModal(true)}
          disabled={loading}
          className="w-full h-11 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-gold-500/35 text-white font-display font-semibold text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Google Cloud Sign In
        </button>

        <div className="mt-6 pt-5 border-t border-white/5 text-[9px] text-center text-zinc-600 uppercase tracking-widest font-mono flex items-center justify-center gap-1">
          <Sparkles className="w-3 h-3 text-gold-500/40" />
          ML Embedding Space • R3F WebGL Cosmos
        </div>
      </div>

      {/* Simulated Google OAuth Dialog Overlay */}
      {showGoogleModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="max-w-sm w-full glass-panel border-gold-500/20 rounded-2xl p-6 shadow-2xl text-center relative overflow-hidden">
            
            <div className="absolute top-0 left-0 w-24 h-24 rounded-full bg-gold-500/5 blur-xl pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-24 h-24 rounded-full bg-blue-500/5 blur-xl pointer-events-none" />

            <div className="flex justify-center mb-4">
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
            </div>
            
            <h3 className="text-sm font-display font-bold text-white uppercase tracking-wider mb-1">
              Select Google Account
            </h3>
            <p className="text-[10px] text-zinc-500 mb-5 leading-normal max-w-[250px] mx-auto font-mono">
              OAuth login mock system. Select a developer identity to authenticate.
            </p>

            <div className="space-y-2 mb-5">
              {mockGoogleAccounts.map((acc, idx) => (
                <button
                  key={idx}
                  onClick={() => handleGoogleSelect(acc)}
                  className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-gold-500/10 hover:border-gold-500/20 transition-all flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-gold-950/30 border border-gold-500/20 text-gold-400 font-display font-semibold flex items-center justify-center text-xs">
                    {acc.avatar}
                  </div>
                  <div className="overflow-hidden">
                    <span className="text-xs font-semibold text-white block truncate">{acc.name}</span>
                    <span className="text-[9px] text-zinc-500 block truncate font-mono">{acc.email}</span>
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowGoogleModal(false)}
              className="text-[10px] text-zinc-500 hover:text-white uppercase font-mono tracking-widest cursor-pointer"
            >
              Cancel Authorization
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
