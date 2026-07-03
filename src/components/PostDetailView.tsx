import React, { useState, useEffect } from "react";
import { BlogPost, PostComment, UserProfile } from "../types";
import { 
  getBlogPost, 
  getPostComments, 
  addPostComment, 
  deletePostComment, 
  toggleLikePost, 
  incrementPostViews 
} from "../lib/firebase";
import { ArrowLeft, ThumbsUp, Eye, MessageSquare, Send, Trash2, Calendar, Clock, Bookmark, Share2 } from "lucide-react";

interface PostDetailViewProps {
  postId: string;
  user: UserProfile | null;
  onBack: () => void;
  onOpenAuth: () => void;
}

export default function PostDetailView({ postId, user, onBack, onOpenAuth }: PostDetailViewProps) {
  const [post, setPost] = useState<BlogPost | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [commentLoading, setCommentLoading] = useState(false);
  const [liked, setLiked] = useState(false);
  const [localLikesCount, setLocalLikesCount] = useState(0);

  // Load post details and comments
  useEffect(() => {
    async function loadPostData() {
      setLoading(true);
      try {
        // Increment view count server-side/client-side once
        await incrementPostViews(postId);
        
        const fetchedPost = await getBlogPost(postId);
        if (fetchedPost) {
          setPost(fetchedPost);
          setLocalLikesCount(fetchedPost.likesCount);
          if (user) {
            setLiked(fetchedPost.likes.includes(user.uid));
          }
          
          // Load comments
          const fetchedComments = await getPostComments(postId);
          setComments(fetchedComments);
        }
      } catch (error) {
        console.error("Error loading post data:", error);
      } finally {
        setLoading(false);
      }
    }
    loadPostData();
  }, [postId, user?.uid]);

  const handleLike = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }

    if (!post) return;

    try {
      const isCurrentlyLiked = liked;
      // Toggle client-side state immediately for responsive feel
      setLiked(!isCurrentlyLiked);
      setLocalLikesCount(prev => isCurrentlyLiked ? prev - 1 : prev + 1);

      await toggleLikePost(post.id, user.uid, isCurrentlyLiked);
    } catch (error) {
      console.error("Error toggling like:", error);
      // Revert state if error
      setLiked(liked);
      setLocalLikesCount(post.likesCount);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }

    if (!newCommentText.trim()) return;

    setCommentLoading(true);
    try {
      const commentId = `comment_${Date.now()}`;
      const commentData = {
        id: commentId,
        postId: postId,
        authorId: user.uid,
        authorName: user.displayName,
        authorPhoto: user.photoURL,
        content: newCommentText.trim()
      };

      const addedComment = await addPostComment(postId, commentData);
      setComments(prev => [...prev, addedComment]);
      setNewCommentText("");
    } catch (error) {
      console.error("Error adding comment:", error);
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm("Are you sure you want to delete this comment?")) return;

    try {
      await deletePostComment(postId, commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (error) {
      console.error("Error deleting comment:", error);
    }
  };

  const getReadTime = (text: string) => {
    const words = text.trim().split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };

  // Safe renderer to convert linebreaks & simple markdown formatting (bold, subheaders) to beautiful styled elements
  const renderFormattedContent = (content: string) => {
    const lines = content.split("\n");
    return lines.map((line, index) => {
      const trimmed = line.trim();
      
      // Empty line -> Spacing paragraph
      if (!trimmed) {
        return <div key={index} className="h-4" />;
      }
      
      // Headers (e.g. ### Header or ## Header)
      if (trimmed.startsWith("###")) {
        return (
          <h4 key={index} className="text-base font-sans font-bold text-slate-800 mt-5 mb-2 leading-tight">
            {trimmed.replace(/^###\s*/, "")}
          </h4>
        );
      }
      if (trimmed.startsWith("##")) {
        return (
          <h3 key={index} className="text-xl font-sans font-extrabold text-slate-900 mt-6 mb-3 leading-snug">
            {trimmed.replace(/^##\s*/, "")}
          </h3>
        );
      }
      if (trimmed.startsWith("#")) {
        return (
          <h2 key={index} className="text-2xl font-sans font-black text-slate-900 mt-8 mb-4 leading-none">
            {trimmed.replace(/^#\s*/, "")}
          </h2>
        );
      }

      // Bullet Lists (e.g. * Item or - Item)
      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        return (
          <ul key={index} className="list-disc pl-6 text-slate-600 space-y-1 mb-2 text-sm leading-relaxed">
            <li>{trimmed.slice(2)}</li>
          </ul>
        );
      }

      // Numbered lists (e.g. 1. Item)
      const listMatch = trimmed.match(/^(\d+)\.\s(.*)/);
      if (listMatch) {
        return (
          <ol key={index} className="list-decimal pl-6 text-slate-600 space-y-1 mb-2 text-sm leading-relaxed">
            <li>{listMatch[2]}</li>
          </ol>
        );
      }

      // Blockquotes (e.g. > Quote)
      if (trimmed.startsWith(">")) {
        return (
          <blockquote key={index} className="border-l-4 border-indigo-500 bg-indigo-50/50 px-4 py-2.5 my-4 text-slate-600 italic rounded-r-lg text-sm">
            {trimmed.replace(/^>\s*/, "")}
          </blockquote>
        );
      }

      // Standard paragraph
      return (
        <p key={index} className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4 font-normal">
          {trimmed}
        </p>
      );
    });
  };

  if (loading) {
    return (
      <div id="detail-loading" className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-400">Loading publication details...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div id="detail-error" className="text-center py-20 max-w-md mx-auto px-4">
        <h3 className="text-xl font-bold text-slate-800">Publication not found</h3>
        <p className="text-sm text-slate-500 mt-2">The article you are looking for may have been removed, drafted, or renamed by the author.</p>
        <button
          id="detail-error-back-btn"
          onClick={onBack}
          className="mt-6 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
        >
          Return to Discover
        </button>
      </div>
    );
  }

  const readTime = getReadTime(post.content);

  return (
    <div id="post-detail-container" className="py-6 max-w-3xl mx-auto px-2 sm:px-4 animate-fade-in">
      {/* Back Button and Navigation options */}
      <div className="flex items-center justify-between mb-6">
        <button
          id="post-detail-back-btn"
          onClick={onBack}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to Feed</span>
        </button>

        <div className="flex items-center gap-2">
          <button 
            id="share-article-btn"
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Article link copied to clipboard!");
            }}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all cursor-pointer"
            title="Copy Link"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {/* Main Publication */}
      <article className="bg-white border border-slate-100 rounded-3xl shadow-xs overflow-hidden">
        {/* Cover image banner */}
        {post.coverImage && (
          <div className="h-64 sm:h-80 w-full bg-slate-50 relative">
            <img
              src={post.coverImage}
              alt={post.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Header Metadata */}
        <div className="p-6 sm:p-10 pb-0 space-y-4">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-md text-xs font-mono tracking-wide uppercase font-semibold">
              {post.category}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-sans font-black text-slate-900 tracking-tight leading-tight">
            {post.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-500 leading-relaxed font-medium italic">
            {post.summary}
          </p>

          {/* Author info card */}
          <div className="pt-4 border-t border-slate-50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={post.authorPhoto || `https://api.dicebear.com/7.x/adventurer/svg?seed=${post.authorId}`}
                alt={post.authorName}
                className="w-10 h-10 rounded-full border border-slate-100 object-cover"
              />
              <div>
                <span className="text-sm font-bold text-slate-800 block leading-none">
                  {post.authorName}
                </span>
                <span className="text-[10px] font-mono text-indigo-600 font-semibold tracking-wide uppercase">
                  Author
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-slate-400 text-xs font-mono">
              <div className="flex items-center gap-1.5">
                <Calendar size={13} />
                <span>{formatDate(post.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock size={13} />
                <span>{readTime} min read</span>
              </div>
            </div>
          </div>
        </div>

        {/* Styled Post Content Body */}
        <div id="post-body-content" className="p-6 sm:p-10 pt-8 border-b border-slate-50">
          {renderFormattedContent(post.content)}
        </div>

        {/* Likes and stats footer */}
        <div className="bg-slate-50/50 p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              id="like-post-btn"
              onClick={handleLike}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${
                liked
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-xs scale-102"
                  : "bg-white border-slate-200 text-slate-600 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <ThumbsUp size={15} className={liked ? "fill-white" : ""} />
              <span>{liked ? "Liked" : "Like"} ({localLikesCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-1 text-slate-400 text-sm font-mono">
            <Eye size={15} />
            <span>{post.views + 1} views</span>
          </div>
        </div>
      </article>

      {/* Tags section */}
      {post.tags && post.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {post.tags.map(tag => (
            <span key={tag} className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Comments Section */}
      <section id="comments-section" className="mt-10 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-slate-700" />
            <h3 className="text-lg font-sans font-bold text-slate-800">
              Comments ({comments.length})
            </h3>
          </div>
        </div>

        {/* Comment Entry Form */}
        {user ? (
          <form onSubmit={handleAddComment} className="flex gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-2xs">
            <img
              src={user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`}
              alt={user.displayName}
              className="w-8 h-8 rounded-full border border-slate-100 object-cover mt-1 flex-shrink-0"
            />
            <div className="flex-1 flex flex-col sm:flex-row gap-3">
              <textarea
                id="comment-text-input"
                rows={1}
                required
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Share your thoughts on this article..."
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-slate-800 bg-slate-50/30 resize-none h-10 min-h-10"
              />
              <button
                id="submit-comment-btn"
                type="submit"
                disabled={commentLoading || !newCommentText.trim()}
                className="py-2 px-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 h-10 whitespace-nowrap"
              >
                <Send size={13} />
                <span>Publish</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 bg-slate-50 border border-slate-100 text-center rounded-2xl">
            <p className="text-xs text-slate-500">
              Have something to say?{" "}
              <button
                id="comment-signin-btn"
                onClick={onOpenAuth}
                className="text-indigo-600 hover:underline font-bold"
              >
                Sign In
              </button>{" "}
              to join the conversation and write comments.
            </p>
          </div>
        )}

        {/* Comments List */}
        <div id="comments-list" className="space-y-4">
          {comments.length > 0 ? (
            comments.map((comment) => (
              <div 
                id={`comment-item-${comment.id}`}
                key={comment.id} 
                className="flex gap-3.5 bg-white p-4 rounded-2xl border border-slate-50 hover:border-slate-100 transition-all"
              >
                <img
                  src={comment.authorPhoto || `https://api.dicebear.com/7.x/adventurer/svg?seed=${comment.authorId}`}
                  alt={comment.authorName}
                  className="w-7 h-7 rounded-full border border-slate-100 object-cover flex-shrink-0 mt-0.5"
                />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800">
                        {comment.authorName}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono ml-2">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>

                    {/* Delete option */}
                    {user && (user.uid === comment.authorId || user.uid === post.authorId) && (
                      <button
                        id={`delete-comment-${comment.id}`}
                        onClick={() => handleDeleteComment(comment.id)}
                        className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all cursor-pointer"
                        title="Delete Comment"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal whitespace-pre-line">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6 text-slate-400 text-xs italic">
              No comments on this publication yet. Be the first to express your thoughts!
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
