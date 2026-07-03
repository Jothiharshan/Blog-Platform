import React, { useState } from "react";
import { UserProfile } from "../types";
import { updateUserProfile } from "../lib/firebase";
import { Save, User, FileText, Camera, AlertCircle, Sparkles } from "lucide-react";

interface ProfileViewProps {
  user: UserProfile;
  onUpdateUser: (updatedUser: UserProfile) => void;
}

const AVATAR_TEMPLATES = [
  "adventurer", "bottts", "avataaars", "micah", "lorelei", "pixel-art"
];

export default function ProfileView({ user, onUpdateUser }: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio || "");
  const [username, setUsername] = useState(user.username || "");
  const [photoURL, setPhotoURL] = useState(user.photoURL || "");
  
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !username.trim()) {
      setError("Display Name and Username are required.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(false);

    const updatedProfile: UserProfile = {
      ...user,
      displayName: displayName.trim(),
      bio: bio.trim(),
      username: username.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
      photoURL: photoURL.trim()
    };

    try {
      await updateUserProfile(user.uid, {
        displayName: updatedProfile.displayName,
        bio: updatedProfile.bio,
        username: updatedProfile.username,
        photoURL: updatedProfile.photoURL
      });
      
      onUpdateUser(updatedProfile);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error("Error updating user profile:", err);
      setError(err?.message || "Failed to update profile settings.");
    } finally {
      setSaving(false);
    }
  };

  const selectAvatarTemplate = (template: string) => {
    const seed = Math.floor(Math.random() * 10000);
    const url = `https://api.dicebear.com/7.x/${template}/svg?seed=${seed}`;
    setPhotoURL(url);
  };

  return (
    <div id="profile-container" className="py-6 max-w-4xl mx-auto px-2 sm:px-4 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        
        {/* Left column: Preview Card */}
        <div id="author-card-preview" className="bg-slate-900 text-slate-100 rounded-3xl p-6 border border-slate-800 space-y-5 text-center shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl pointer-events-none"></div>
          
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-[10px] font-mono font-semibold uppercase tracking-wider mb-2">
            <Sparkles size={10} />
            <span>Author Showcase Card</span>
          </div>

          {/* Profile Photo */}
          <div className="relative w-24 h-24 mx-auto">
            <img
              src={photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`}
              alt={displayName}
              className="w-full h-full rounded-full border-2 border-indigo-500 object-cover bg-slate-800"
            />
          </div>

          {/* User Details */}
          <div>
            <h3 className="font-sans font-extrabold text-lg text-white leading-tight">
              {displayName || "Unnamed Author"}
            </h3>
            <span className="text-xs font-mono text-indigo-400 font-semibold mt-0.5 block">
              @{username || "username"}
            </span>
          </div>

          <p className="text-xs text-slate-400 font-normal leading-relaxed italic max-w-xs mx-auto">
            "{bio || "Write some charming info about your creative mindset!"}"
          </p>

          <div className="pt-4 border-t border-slate-800 text-[10px] text-slate-500 font-mono">
            MEMBER SINCE {new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase()}
          </div>
        </div>

        {/* Right column: Editable Form */}
        <form onSubmit={handleSubmit} className="md:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <h2 className="text-xl font-sans font-bold text-slate-800 tracking-tight">Profile Settings</h2>
            <p className="text-xs text-slate-400 font-medium">Customize your author identity and details visible across the network.</p>
          </div>

          {success && (
            <div id="profile-success-alert" className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs rounded-xl font-semibold leading-none">
              ✓ Profile settings updated successfully!
            </div>
          )}

          {error && (
            <div id="profile-error-alert" className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-medium leading-relaxed">
              <AlertCircle size={14} className="inline mr-1" />
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Display Name */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Display Name (Author Pseudonym)
              </label>
              <input
                id="profile-displayName-input"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Jane Doe"
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 font-semibold"
              />
            </div>

            {/* Username / Author Handle */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Author Handle / Handle Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 font-mono text-sm">
                  @
                </span>
                <input
                  id="profile-username-input"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. janedoe"
                  className="w-full text-sm pl-7 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 font-mono"
                />
              </div>
            </div>

            {/* Avatar URL and Generator */}
            <div className="space-y-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                  <span>Avatar Photo URL</span>
                  <Camera size={13} className="text-slate-400" />
                </label>
                <input
                  id="profile-avatar-input"
                  type="url"
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  placeholder="https://api.dicebear.com/your-custom-avatar.svg"
                  className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 bg-white"
                />
              </div>

              {/* Vector generators */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono tracking-wide text-slate-400 block">
                  Click to generate cool Vector Avatars:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_TEMPLATES.map((t) => (
                    <button
                      id={`generate-avatar-${t}`}
                      key={t}
                      type="button"
                      onClick={() => selectAvatarTemplate(t)}
                      className="text-[9px] px-2.5 py-1 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-md font-semibold transition-all cursor-pointer capitalize"
                    >
                      {t.replace("-", " ")}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Author Biography */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Author Biography
              </label>
              <textarea
                id="profile-bio-input"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your literary journey, expertise, or hobbies with your audience..."
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 leading-relaxed resize-none"
              />
            </div>
          </div>

          <button
            id="profile-save-btn"
            type="submit"
            disabled={saving}
            className="w-full py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl font-semibold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <Save size={16} />
                <span>Save Profile Changes</span>
              </>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
