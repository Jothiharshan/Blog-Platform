import React from "react";
import { UserProfile, ActiveTab } from "../types";
import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";
import { BookOpen, PenTool, LayoutDashboard, User, LogIn, LogOut, ChevronDown } from "lucide-react";

interface HeaderProps {
  user: UserProfile | null;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenAuth: () => void;
}

export default function Header({ user, activeTab, setActiveTab, onOpenAuth }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveTab("feed");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  return (
    <header id="app-header" className="bg-white border-b border-slate-100 sticky top-0 z-40 backdrop-blur-md bg-opacity-95">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo / Brand Title */}
        <div 
          id="brand-logo-container"
          onClick={() => setActiveTab("feed")} 
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="bg-indigo-600 text-white p-2 rounded-xl shadow-xs group-hover:scale-105 transition-transform duration-200">
            <BookOpen size={20} className="stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-sans font-bold text-lg text-slate-800 tracking-tight leading-none">
              InkSpire
            </h1>
            <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase font-medium mt-0.5 block">
              Writing Platform
            </span>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav id="desktop-nav" className="hidden md:flex items-center gap-1.5">
          <button
            id="nav-feed-btn"
            onClick={() => setActiveTab("feed")}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === "feed" || activeTab === "read"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <BookOpen size={16} />
            <span>Discover</span>
          </button>

          {user && (
            <>
              <button
                id="nav-write-btn"
                onClick={() => setActiveTab("write")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 ${
                  activeTab === "write"
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <PenTool size={16} />
                <span>Write Post</span>
              </button>

              <button
                id="nav-dashboard-btn"
                onClick={() => setActiveTab("dashboard")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 ${
                  activeTab === "dashboard"
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <LayoutDashboard size={16} />
                <span>Dashboard</span>
              </button>
            </>
          )}
        </nav>

        {/* User Auth Section */}
        <div id="header-auth-section" className="flex items-center gap-3">
          {user ? (
            <div className="relative">
              <button
                id="header-profile-dropdown-trigger"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all cursor-pointer text-left"
              >
                <img
                  src={user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`}
                  alt={user.displayName}
                  className="w-8 h-8 rounded-full border border-slate-100 object-cover"
                />
                <div className="hidden sm:block">
                  <div className="text-xs font-semibold text-slate-800 leading-tight">
                    {user.displayName}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 leading-none">
                    @{user.username || "writer"}
                  </div>
                </div>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {dropdownOpen && (
                <>
                  <div 
                    onClick={() => setDropdownOpen(false)} 
                    className="fixed inset-0 z-40"
                  />
                  <div 
                    id="header-profile-dropdown"
                    className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    <div className="px-3.5 py-2 border-b border-slate-50 md:hidden">
                      <div className="text-sm font-semibold text-slate-800">
                        {user.displayName}
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        @{user.username}
                      </div>
                    </div>

                    {/* Mobile Only Nav items */}
                    <div className="md:hidden py-1 border-b border-slate-50">
                      <button
                        onClick={() => {
                          setActiveTab("feed");
                          setDropdownOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-2"
                      >
                        <BookOpen size={15} />
                        Discover
                      </button>
                      <button
                        onClick={() => {
                          setActiveTab("write");
                          setDropdownOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-2"
                      >
                        <PenTool size={15} />
                        Write Post
                      </button>
                      <button
                        onClick={() => {
                          setActiveTab("dashboard");
                          setDropdownOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-2"
                      >
                        <LayoutDashboard size={15} />
                        Dashboard
                      </button>
                    </div>

                    <button
                      id="dropdown-profile-btn"
                      onClick={() => {
                        setActiveTab("profile");
                        setDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50 flex items-center gap-2"
                    >
                      <User size={15} />
                      Profile Settings
                    </button>

                    <button
                      id="dropdown-signout-btn"
                      onClick={() => {
                        handleSignOut();
                        setDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <LogOut size={15} />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              id="header-signin-btn"
              onClick={onOpenAuth}
              className="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer flex items-center gap-2 shadow-xs"
            >
              <LogIn size={15} />
              <span>Join Platform</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
