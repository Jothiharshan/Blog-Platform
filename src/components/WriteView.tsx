import React, { useState, useEffect } from "react";
import { BlogPost, UserProfile } from "../types";
import { createBlogPost, updateBlogPost, getBlogPost } from "../lib/firebase";
import { 
  Sparkles, 
  Save, 
  Send, 
  Tag, 
  Image as ImageIcon, 
  Wand2, 
  Eye, 
  HelpCircle, 
  Check, 
  ListOrdered, 
  Heading1, 
  Heading2, 
  Quote 
} from "lucide-react";

interface WriteViewProps {
  user: UserProfile;
  editPostId: string | null;
  onSuccess: (postId?: string) => void;
  onCancel: () => void;
}

const CATEGORIES = ["Technology", "Design", "Business", "Lifestyle", "Creative", "Science"];

const COVER_PRESETS = [
  { name: "Tech / Cyber", url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80" },
  { name: "Workspace", url: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80" },
  { name: "Creative Art", url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80" },
  { name: "Nature/Zen", url: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80" },
  { name: "Strategy/Idea", url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80" }
];

export default function WriteView({ user, editPostId, onSuccess, onCancel }: WriteViewProps) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [coverImage, setCoverImage] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("published");

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);

  // AI Assistant States
  const [aiAction, setAiAction] = useState<"outline" | "polish" | "summary" | "tags" | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState("");

  // Load post details for edit mode
  useEffect(() => {
    async function loadPostToEdit() {
      if (!editPostId) return;
      setInitialLoading(true);
      try {
        const post = await getBlogPost(editPostId);
        if (post) {
          setTitle(post.title);
          setSummary(post.summary);
          setContent(post.content);
          setCategory(post.category);
          setCoverImage(post.coverImage || "");
          setTagsInput(post.tags.join(", "));
          setStatus(post.status);
        }
      } catch (error) {
        console.error("Error loading post to edit:", error);
      } finally {
        setInitialLoading(false);
      }
    }
    loadPostToEdit();
  }, [editPostId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setLoading(true);
    const tags = tagsInput
      .split(",")
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);

    const postData = {
      title: title.trim(),
      summary: summary.trim() || content.trim().slice(0, 150) + "...",
      content: content.trim(),
      category: category,
      coverImage: coverImage.trim() || COVER_PRESETS[1].url,
      tags: tags,
      status: status,
      authorId: user.uid,
      authorName: user.displayName,
      authorPhoto: user.photoURL,
    };

    try {
      if (editPostId) {
        await updateBlogPost(editPostId, postData);
        onSuccess(editPostId);
      } else {
        const newId = `post_${Date.now()}`;
        await createBlogPost({
          ...postData,
          id: newId
        });
        onSuccess(newId);
      }
    } catch (error) {
      console.error("Error saving post:", error);
      alert("Failed to save post. Please verify your connection.");
    } finally {
      setLoading(false);
    }
  };

  // Call the Gemini Express backend helper
  const handleAIAction = async (action: "outline" | "polish" | "summary" | "tags") => {
    setAiAction(action);
    setAiLoading(true);
    setAiError(null);
    setAiResult("");

    try {
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          title: title || "New Blog Post Ideas",
          text: content || summary || title
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Generation request failed");
      }

      setAiResult(data.result);
    } catch (err: any) {
      console.error("AI Assistant error:", err);
      setAiError(err?.message || "Something went wrong during generation. Make sure GEMINI_API_KEY is configured.");
    } finally {
      setAiLoading(false);
    }
  };

  const applyAIResult = () => {
    if (!aiResult) return;

    if (aiAction === "outline") {
      setContent(prev => (prev ? prev + "\n\n" + aiResult : aiResult));
    } else if (aiAction === "polish") {
      setContent(aiResult);
    } else if (aiAction === "summary") {
      setSummary(aiResult);
    } else if (aiAction === "tags") {
      setTagsInput(aiResult);
    }

    // Reset AI panel
    setAiResult("");
    setAiAction(null);
  };

  // Markdown Toolbar helper
  const insertMarkdown = (syntax: string) => {
    const textarea = document.getElementById("editor-textarea") as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    let replacement = "";

    if (syntax === "h2") replacement = `## ${selectedText || "Heading 2"}\n`;
    else if (syntax === "h3") replacement = `### ${selectedText || "Heading 3"}\n`;
    else if (syntax === "list") replacement = `* ${selectedText || "List item"}\n`;
    else if (syntax === "quote") replacement = `> ${selectedText || "Blockquote"}\n`;

    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);
    
    // Reset cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + replacement.length, start + replacement.length);
    }, 0);
  };

  if (initialLoading) {
    return (
      <div id="editor-loading" className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-400">Opening workspace, please wait...</p>
      </div>
    );
  }

  return (
    <div id="write-view-container" className="py-6 max-w-6xl mx-auto px-2 sm:px-4 animate-fade-in">
      <div className="flex flex-col lg:flex-row items-start gap-8">
        
        {/* Left Side: Writing Editor Form */}
        <form onSubmit={handleSubmit} className="flex-1 w-full space-y-6 bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-xs">
          {/* Header Action Row */}
          <div className="flex items-center justify-between border-b border-slate-50 pb-4 mb-4">
            <div>
              <h2 className="text-xl font-sans font-bold text-slate-800 tracking-tight">
                {editPostId ? "Edit Article" : "Create New Article"}
              </h2>
              <p className="text-xs text-slate-400 font-medium">Compose, polish with AI, and share.</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="editor-cancel-btn"
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>

              <button
                id="editor-save-draft-btn"
                type="submit"
                onClick={() => setStatus("draft")}
                className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <Save size={14} />
                <span>Save Draft</span>
              </button>

              <button
                id="editor-publish-btn"
                type="submit"
                onClick={() => setStatus("published")}
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send size={14} />
                <span>{editPostId ? "Update" : "Publish"}</span>
              </button>
            </div>
          </div>

          {/* Form Content */}
          <div className="space-y-4">
            {/* Title */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Article Title
              </label>
              <input
                id="post-title-input"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Make it catchy and descriptive..."
                className="w-full text-base sm:text-lg px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-sans font-semibold text-slate-800"
              />
            </div>

            {/* Split Row: Category and Tags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Category
                </label>
                <select
                  id="post-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white text-slate-800 font-medium h-[38px]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                  <span>Tags (comma-separated)</span>
                  <Tag size={12} className="text-slate-400" />
                </label>
                <input
                  id="post-tags-input"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g. startup, future, react"
                  className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800"
                />
              </div>
            </div>

            {/* Cover Image URL & Presets */}
            <div className="space-y-2 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                  <span>Cover Image URL</span>
                  <ImageIcon size={13} className="text-slate-400" />
                </label>
                <input
                  id="post-cover-input"
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://images.unsplash.com/your-custom-image-url..."
                  className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 bg-white"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono tracking-wide text-slate-400 block">
                  Quick Premium Presets:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {COVER_PRESETS.map((p) => (
                    <button
                      id={`preset-cover-${p.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
                      key={p.name}
                      type="button"
                      onClick={() => setCoverImage(p.url)}
                      className={`text-[10px] px-2.5 py-1 rounded-md border transition-all cursor-pointer font-medium ${
                        coverImage === p.url
                          ? "bg-indigo-600 border-indigo-600 text-white"
                          : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Summary / Excerpt */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Excerpt / Brief Summary
              </label>
              <textarea
                id="post-summary-input"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Give a quick, captivating 1-2 sentence preview for readers browsing the home feed..."
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-800 font-normal leading-relaxed resize-none"
              />
            </div>

            {/* Article Content Textarea with Markdown Toolbar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Article Content
                </label>

                {/* Markdown Toolbar */}
                <div className="flex items-center gap-1.5 bg-slate-50 px-1.5 py-1 rounded-lg border border-slate-100">
                  <button
                    type="button"
                    onClick={() => insertMarkdown("h2")}
                    className="p-1 hover:bg-white hover:shadow-2xs rounded-md text-slate-500 cursor-pointer"
                    title="Header 2"
                  >
                    <Heading1 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown("h3")}
                    className="p-1 hover:bg-white hover:shadow-2xs rounded-md text-slate-500 cursor-pointer"
                    title="Header 3"
                  >
                    <Heading2 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown("quote")}
                    className="p-1 hover:bg-white hover:shadow-2xs rounded-md text-slate-500 cursor-pointer"
                    title="Blockquote"
                  >
                    <Quote size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown("list")}
                    className="p-1 hover:bg-white hover:shadow-2xs rounded-md text-slate-500 cursor-pointer"
                    title="Bullet List"
                  >
                    <ListOrdered size={13} />
                  </button>
                </div>
              </div>

              <textarea
                id="editor-textarea"
                rows={16}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your beautiful story here... Use standard layout or make use of our markdown toolbar to add headings, list items, and blockquotes. Pro tip: Use the AI co-writer sidebar to boost your writing workflow!"
                className="w-full text-sm sm:text-base px-4 py-3 border border-slate-200 rounded-2xl focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-sans text-slate-700 leading-relaxed"
              />
            </div>
          </div>
        </form>

        {/* Right Side: AI Writing Workspace Panel */}
        <aside id="ai-workspace" className="w-full lg:w-80 bg-slate-900 text-slate-100 rounded-3xl p-5 sm:p-6 shadow-lg border border-slate-800 space-y-6">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-500/15 p-1.5 rounded-lg text-indigo-400">
                <Sparkles size={16} />
              </div>
              <h3 className="font-sans font-bold text-sm tracking-tight text-white">
                AI Co-Writer Panel
              </h3>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-widest text-indigo-400 font-semibold">
              Gemini Powered
            </span>
          </div>

          <div className="space-y-4">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Supercharge your creative writing flow. Leverage Gemini AI to outline structure, perfect sentences, draft summaries, and discover relevant tags.
            </p>

            {/* AI Prompts / Actions buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                id="ai-generate-outline-btn"
                type="button"
                onClick={() => handleAIAction("outline")}
                disabled={aiLoading || !title}
                className="p-2.5 bg-slate-800 hover:bg-slate-700/80 disabled:opacity-40 text-left rounded-xl border border-slate-700/50 transition-all cursor-pointer group"
              >
                <div className="text-white text-[11px] font-bold group-hover:text-indigo-300">Generate Outline</div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-medium">Uses post title</div>
              </button>

              <button
                id="ai-polish-draft-btn"
                type="button"
                onClick={() => handleAIAction("polish")}
                disabled={aiLoading || !content}
                className="p-2.5 bg-slate-800 hover:bg-slate-700/80 disabled:opacity-40 text-left rounded-xl border border-slate-700/50 transition-all cursor-pointer group"
              >
                <div className="text-white text-[11px] font-bold group-hover:text-indigo-300">Polish & Correct</div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-medium">Refines current text</div>
              </button>

              <button
                id="ai-write-summary-btn"
                type="button"
                onClick={() => handleAIAction("summary")}
                disabled={aiLoading || !content}
                className="p-2.5 bg-slate-800 hover:bg-slate-700/80 disabled:opacity-40 text-left rounded-xl border border-slate-700/50 transition-all cursor-pointer group"
              >
                <div className="text-white text-[11px] font-bold group-hover:text-indigo-300">Draft Summary</div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-medium">For excerpt field</div>
              </button>

              <button
                id="ai-suggest-tags-btn"
                type="button"
                onClick={() => handleAIAction("tags")}
                disabled={aiLoading || !content}
                className="p-2.5 bg-slate-800 hover:bg-slate-700/80 disabled:opacity-40 text-left rounded-xl border border-slate-700/50 transition-all cursor-pointer group"
              >
                <div className="text-white text-[11px] font-bold group-hover:text-indigo-300">Suggest Tags</div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-medium">For category & tags</div>
              </button>
            </div>
          </div>

          {/* AI Result Area */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            {aiLoading && (
              <div id="ai-generating-loader" className="flex flex-col items-center justify-center py-8 gap-2 bg-slate-800/50 rounded-2xl border border-slate-800 animate-pulse">
                <Wand2 className="w-6 h-6 text-indigo-400 animate-spin" />
                <span className="text-[10px] text-slate-300 font-semibold tracking-wider uppercase font-mono">Generating response...</span>
              </div>
            )}

            {aiError && (
              <div id="ai-error-notice" className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] rounded-xl leading-relaxed">
                {aiError}
              </div>
            )}

            {aiResult && !aiLoading && (
              <div id="ai-results-panel" className="space-y-3 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono tracking-wider text-indigo-400 font-bold uppercase flex items-center gap-1">
                    <Check size={11} /> Ready to Insert
                  </span>
                  <button
                    id="ai-discard-btn"
                    onClick={() => {
                      setAiResult("");
                      setAiAction(null);
                    }}
                    className="text-[10px] text-slate-400 hover:text-white hover:underline cursor-pointer"
                  >
                    Discard
                  </button>
                </div>

                <div className="bg-slate-800 border border-slate-700/50 p-3.5 rounded-xl max-h-56 overflow-y-auto text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap scrollbar-none">
                  {aiResult}
                </div>

                <button
                  id="ai-insert-content-btn"
                  onClick={applyAIResult}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Sparkles size={12} />
                  <span>
                    {aiAction === "outline" ? "Insert into Content" : 
                     aiAction === "polish" ? "Replace Content" :
                     aiAction === "summary" ? "Apply to Excerpt" : "Apply as Tags"}
                  </span>
                </button>
              </div>
            )}

            {!aiLoading && !aiResult && (
              <div className="p-6 bg-slate-800/30 border border-dashed border-slate-800 rounded-2xl text-center">
                <HelpCircle size={18} className="text-slate-600 mx-auto mb-2" />
                <span className="text-[10px] text-slate-500 font-medium block">
                  Select an AI co-writer command above to start generating contents.
                </span>
              </div>
            )}
          </div>
        </aside>

      </div>
    </div>
  );
}
