export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  bio?: string;
  username?: string;
  createdAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  content: string;
  summary: string;
  coverImage?: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  status: "draft" | "published";
  tags: string[];
  category: string;
  views: number;
  likesCount: number;
  likes: string[]; // List of user uids who liked this post
  createdAt: string;
  updatedAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  content: string;
  createdAt: string;
}

export type ActiveTab = "feed" | "write" | "dashboard" | "profile" | "read";
