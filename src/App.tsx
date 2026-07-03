/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, getUserProfile, createUserProfile } from "./lib/firebase";
import { UserProfile, ActiveTab } from "./types";
import Header from "./components/Header";
import FeedView from "./components/FeedView";
import PostDetailView from "./components/PostDetailView";
import WriteView from "./components/WriteView";
import DashboardView from "./components/DashboardView";
import ProfileView from "./components/ProfileView";
import AuthModal from "./components/AuthModal";

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("feed");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [editPostId, setEditPostId] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  // Auth Status listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthChecking(true);
      if (firebaseUser) {
        try {
          // Attempt to retrieve or build the Firestore profile document
          let profile = await getUserProfile(firebaseUser.uid);
          if (!profile) {
            profile = await createUserProfile(firebaseUser);
          }
          setUser(profile);
        } catch (error) {
          console.error("Error synchronizing user profile:", error);
        }
      } else {
        setUser(null);
      }
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSelectPost = (postId: string) => {
    setSelectedPostId(postId);
    setActiveTab("read");
  };

  const handleEditPost = (postId: string) => {
    setEditPostId(postId);
    setActiveTab("write");
  };

  const handleCreateNewPost = () => {
    setEditPostId(null);
    setActiveTab("write");
  };

  const handleWriteSuccess = (postId?: string) => {
    setEditPostId(null);
    if (postId) {
      handleSelectPost(postId);
    } else {
      setActiveTab("dashboard");
    }
  };

  const handleWriteCancel = () => {
    setEditPostId(null);
    setActiveTab("dashboard");
  };

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    setUser(updatedProfile);
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      {/* Header Bar */}
      <Header
        user={user}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          // Clean up sub-states upon navigating away
          if (tab !== "read") setSelectedPostId(null);
          if (tab !== "write") setEditPostId(null);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6">
        {authChecking ? (
          <div id="auth-loader" className="flex flex-col items-center justify-center py-32 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium text-slate-400">Syncing with secure workspace...</p>
          </div>
        ) : (
          <>
            {/* Tab switcher view */}
            {activeTab === "feed" && (
              <FeedView
                onSelectPost={handleSelectPost}
                onOpenAuth={() => setAuthModalOpen(true)}
                userExists={!!user}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === "read" && selectedPostId && (
              <PostDetailView
                postId={selectedPostId}
                user={user}
                onBack={() => {
                  setSelectedPostId(null);
                  setActiveTab("feed");
                }}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {activeTab === "write" && user && (
              <WriteView
                user={user}
                editPostId={editPostId}
                onSuccess={handleWriteSuccess}
                onCancel={handleWriteCancel}
              />
            )}

            {activeTab === "dashboard" && user && (
              <DashboardView
                user={user}
                onEditPost={handleEditPost}
                onSelectPost={handleSelectPost}
                onNavigateToWrite={handleCreateNewPost}
              />
            )}

            {activeTab === "profile" && user && (
              <ProfileView
                user={user}
                onUpdateUser={handleUpdateProfile}
              />
            )}
          </>
        )}
      </main>

      {/* Footer credits */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-16 text-center text-xs text-slate-400 font-mono">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            &copy; {new Date().getFullYear()} InkSpire. Built securely with React, Express and Firebase.
          </div>
          <div className="flex items-center gap-4">
            <span className="bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-md text-[10px] text-slate-500">
              ● Serverless Backend Active
            </span>
          </div>
        </div>
      </footer>

      {/* Popups */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
