import React, { useState, useEffect } from "react";
import { BlogPost, UserProfile } from "../types";
import { getPostsByAuthor, deleteBlogPost, updateBlogPost } from "../lib/firebase";
import { 
  Plus, 
  Eye, 
  ThumbsUp, 
  Calendar, 
  Edit3, 
  Trash2, 
  Globe, 
  FileText, 
  TrendingUp, 
  Award, 
  BookOpen 
} from "lucide-react";

interface DashboardViewProps {
  user: UserProfile;
  onEditPost: (postId: string) => void;
  onSelectPost: (postId: string) => void;
  onNavigateToWrite: () => void;
}

export default function DashboardView({ user, onEditPost, onSelectPost, onNavigateToWrite }: DashboardViewProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAuthorPosts() {
      setLoading(true);
      try {
        const fetchedPosts = await getPostsByAuthor(user.uid);
        setPosts(fetchedPosts);
      } catch (error) {
        console.error("Error loading author posts:", error);
      } finally {
        setLoading(false);
      }
    }
    loadAuthorPosts();
  }, [user.uid]);

  // Aggregate stats
  const totalPosts = posts.length;
  const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);
  const totalLikes = posts.reduce((sum, post) => sum + (post.likesCount || 0), 0);
  
  const handleDelete = async (postId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this article? This action cannot be undone.")) return;

    try {
      await deleteBlogPost(postId);
      setPosts(prev => prev.filter(p => p.id !== postId));
    } catch (error) {
      console.error("Error deleting post:", error);
      alert("Failed to delete the article.");
    }
  };

  const toggleStatus = async (post: BlogPost) => {
    const newStatus: "draft" | "published" = post.status === "draft" ? "published" : "draft";
    try {
      await updateBlogPost(post.id, { status: newStatus });
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, status: newStatus } : p));
    } catch (error) {
      console.error("Error changing status:", error);
      alert("Failed to update status.");
    }
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div id="dashboard-container" className="py-6 space-y-8 animate-fade-in">
      
      {/* Intro section */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Author Workspace Dashboard</span>
          </h2>
          <p className="text-sm text-slate-500 font-medium">Manage your portfolio, examine analytics, and write new articles.</p>
        </div>

        <button
          id="dashboard-write-new-btn"
          onClick={onNavigateToWrite}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Write New Article</span>
        </button>
      </section>

      {/* Analytics Bento Row */}
      <div id="analytics-grid" className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Total Posts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-2xs flex items-center gap-4">
          <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl">
            <BookOpen size={20} />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-wider uppercase text-slate-400 font-bold block">
              Total Publications
            </span>
            <span className="text-2xl font-sans font-bold text-slate-800 font-mono">
              {totalPosts}
            </span>
          </div>
        </div>

        {/* Total Views */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-2xs flex items-center gap-4">
          <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl">
            <TrendingUp size={20} />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-wider uppercase text-slate-400 font-bold block">
              Total View Count
            </span>
            <span className="text-2xl font-sans font-bold text-slate-800 font-mono">
              {totalViews}
            </span>
          </div>
        </div>

        {/* Total Likes */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-2xs flex items-center gap-4">
          <div className="bg-amber-50 text-amber-600 p-3 rounded-xl">
            <Award size={20} />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-wider uppercase text-slate-400 font-bold block">
              Total Likes Received
            </span>
            <span className="text-2xl font-sans font-bold text-slate-800 font-mono">
              {totalLikes}
            </span>
          </div>
        </div>
      </div>

      {/* Publications Listing */}
      <section className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
        <div className="p-5 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
          <h3 className="font-sans font-bold text-sm text-slate-800">Your Articles & Drafts</h3>
          <span className="text-xs text-slate-400 font-mono">{posts.length} entries</span>
        </div>

        {loading ? (
          <div id="dashboard-loading" className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-medium text-slate-400">Loading your manuscript feed...</p>
          </div>
        ) : posts.length > 0 ? (
          <div id="posts-table-container" className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-50 text-[10px] font-mono text-slate-400 uppercase tracking-widest bg-slate-50/20">
                  <th className="py-3 px-5">Title & Info</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Stats</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50/30 transition-all text-sm">
                    {/* Title */}
                    <td className="py-4 px-5">
                      <div className="space-y-1 max-w-sm sm:max-w-md">
                        <span 
                          onClick={() => post.status === "published" && onSelectPost(post.id)}
                          className={`font-semibold text-slate-800 block line-clamp-1 leading-snug ${
                            post.status === "published" ? "hover:text-indigo-600 cursor-pointer" : ""
                          }`}
                        >
                          {post.title}
                        </span>
                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                          <span className="uppercase text-slate-500 font-bold">{post.category}</span>
                          <span className="flex items-center gap-1">
                            <Calendar size={10} />
                            {formatDate(post.createdAt)}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <button
                        id={`toggle-status-${post.id}`}
                        onClick={() => toggleStatus(post)}
                        title="Click to toggle status"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                          post.status === "published"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100"
                            : "bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100"
                        }`}
                      >
                        {post.status === "published" ? (
                          <>
                            <Globe size={11} />
                            <span>Published</span>
                          </>
                        ) : (
                          <>
                            <FileText size={11} />
                            <span>Draft</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Metrics */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
                        <span className="flex items-center gap-1" title="Views">
                          <Eye size={12} className="text-slate-400" />
                          <span>{post.views || 0}</span>
                        </span>
                        <span className="flex items-center gap-1" title="Likes">
                          <ThumbsUp size={11} className="text-slate-400" />
                          <span>{post.likesCount || 0}</span>
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`dashboard-edit-post-${post.id}`}
                          onClick={() => onEditPost(post.id)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer"
                          title="Edit manuscript"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          id={`dashboard-delete-post-${post.id}`}
                          onClick={() => handleDelete(post.id)}
                          className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                          title="Delete permanently"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div id="dashboard-empty" className="text-center py-16 px-4">
            <p className="text-sm text-slate-400 italic">No publications authored yet.</p>
            <button
              id="dashboard-write-first-btn"
              onClick={onNavigateToWrite}
              className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              Compose Your First Article
            </button>
          </div>
        )}
      </section>

    </div>
  );
}
