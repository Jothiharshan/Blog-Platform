import React, { useState, useEffect } from "react";
import { BlogPost, ActiveTab } from "../types";
import { getPublishedPosts } from "../lib/firebase";
import { Search, Eye, ThumbsUp, Calendar, Clock, BookOpen, AlertCircle, Sparkles } from "lucide-react";

interface FeedViewProps {
  onSelectPost: (postId: string) => void;
  onOpenAuth: () => void;
  userExists: boolean;
  setActiveTab: (tab: ActiveTab) => void;
}

const CATEGORIES = ["All", "Technology", "Design", "Business", "Lifestyle", "Creative", "Science"];

export default function FeedView({ onSelectPost, onOpenAuth, userExists, setActiveTab }: FeedViewProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    async function loadPosts() {
      setLoading(true);
      try {
        const fetchedPosts = await getPublishedPosts();
        setPosts(fetchedPosts);
      } catch (error) {
        console.error("Error loading feed posts:", error);
      } finally {
        setLoading(false);
      }
    }
    loadPosts();
  }, []);

  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          post.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === "All" || post.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const getReadTime = (text: string) => {
    const words = text.trim().split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div id="feed-container" className="py-8 animate-fade-in">
      {/* Intro Banner */}
      <section className="mb-10 text-center max-w-2xl mx-auto px-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-700 text-xs font-mono font-semibold uppercase tracking-wider mb-4">
          <Sparkles size={12} className="text-indigo-600 animate-pulse" />
          <span>Curated Articles & Ideas</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-sans font-extrabold text-slate-900 tracking-tight leading-none mb-4">
          Uncover stories, ideas, and expertise
        </h2>
        <p className="text-base text-slate-500 leading-relaxed">
          Welcome to InkSpire—a collaborative full-stack blogging environment where authors publish rich stories and connect with curious minds.
        </p>

        {!userExists && (
          <div className="mt-6 flex justify-center">
            <button
              id="feed-join-banner-btn"
              onClick={onOpenAuth}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <BookOpen size={16} />
              Start Writing Today
            </button>
          </div>
        )}
      </section>

      {/* Filter and Search Bar */}
      <div id="filter-bar" className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs mb-8 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none scroll-smooth">
            {CATEGORIES.map((cat) => (
              <button
                id={`cat-filter-${cat.toLowerCase()}`}
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search size={16} />
            </span>
            <input
              id="feed-search-input"
              type="text"
              placeholder="Search posts or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-sm pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-slate-800 bg-slate-50/50"
            />
          </div>
        </div>
      </div>

      {/* Feed Posts Grid */}
      {loading ? (
        <div id="feed-loading-spinner" className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-400">Curating the finest articles...</p>
        </div>
      ) : filteredPosts.length > 0 ? (
        <div id="posts-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post) => {
            const readTime = getReadTime(post.content);
            return (
              <article
                id={`post-card-${post.id}`}
                key={post.id}
                onClick={() => onSelectPost(post.id)}
                className="bg-white rounded-2xl border border-slate-100 shadow-xs hover:shadow-md hover:border-slate-200/80 transition-all duration-300 overflow-hidden cursor-pointer flex flex-col group h-[440px]"
              >
                {/* Cover Image Container */}
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  <img
                    src={post.coverImage || `https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=600&q=80`}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="bg-slate-900/90 backdrop-blur-md text-white px-2.5 py-1 rounded-md text-[10px] font-mono tracking-wider uppercase font-semibold">
                      {post.category}
                    </span>
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    {/* Meta Rows */}
                    <div className="flex items-center gap-3 text-slate-400 font-medium text-[11px] font-mono">
                      <div className="flex items-center gap-1">
                        <Calendar size={12} />
                        <span>{formatDate(post.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        <span>{readTime} min read</span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-sans font-bold text-slate-800 line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors">
                      {post.title}
                    </h3>

                    {/* Excerpt */}
                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>

                  {/* Footer / Author section */}
                  <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={post.authorPhoto || `https://api.dicebear.com/7.x/adventurer/svg?seed=${post.authorId}`}
                        alt={post.authorName}
                        className="w-6 h-6 rounded-full border border-slate-100 object-cover"
                      />
                      <span className="text-xs font-semibold text-slate-700">
                        {post.authorName}
                      </span>
                    </div>

                    {/* Views & Likes */}
                    <div className="flex items-center gap-2.5 text-slate-400 text-xs">
                      <span className="flex items-center gap-1">
                        <Eye size={12} />
                        <span className="font-mono text-[11px]">{post.views}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <ThumbsUp size={11} />
                        <span className="font-mono text-[11px]">{post.likesCount}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div id="feed-empty-state" className="text-center py-20 px-4 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
          <div className="bg-slate-100 text-slate-400 p-3 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={24} />
          </div>
          <h3 className="text-lg font-sans font-semibold text-slate-700">No blog posts found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery || selectedCategory !== "All"
              ? "No posts match your filters. Try selecting another category or refining your search."
              : "Be the first author! Log in and share your ideas with the world."}
          </p>
          {(searchQuery || selectedCategory !== "All") ? (
            <button
              id="clear-filters-btn"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
              className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            userExists && (
              <button
                id="empty-write-btn"
                onClick={() => setActiveTab("write")}
                className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium cursor-pointer"
              >
                Create First Post
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
