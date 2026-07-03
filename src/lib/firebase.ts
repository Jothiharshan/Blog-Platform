import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInAnonymously,
  onAuthStateChanged,
  User
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  collection, 
  query, 
  where, 
  orderBy, 
  updateDoc, 
  deleteDoc,
  arrayUnion,
  arrayRemove,
  increment,
  getDocFromServer,
  limit
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { UserProfile, BlogPost, PostComment } from "../types";

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

// CRITICAL CONSTRAINT: Test connection on app start
async function testConnection() {
  try {
    // Attempt a light read to test connection
    await getDocFromServer(doc(db, 'test-connection-temp', 'probe'));
    console.log("Firebase connection established successfully.");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or network status.", error);
    } else {
      console.log("Firebase connection test complete (database initialized).");
    }
  }
}
testConnection();

/* --- Firestore User Profiles Helper Methods --- */

export async function createUserProfile(user: User, customUsername?: string): Promise<UserProfile> {
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  }

  const defaultUsername = customUsername || user.email?.split("@")[0] || `user_${user.uid.slice(0, 5)}`;
  const newProfile: UserProfile = {
    uid: user.uid,
    displayName: user.displayName || defaultUsername,
    email: user.email || "anonymous@blogplatform.com",
    photoURL: user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`,
    bio: "This user hasn't written a bio yet.",
    username: defaultUsername,
    createdAt: new Date().toISOString(),
  };

  await setDoc(userRef, newProfile);
  return newProfile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const userRef = doc(db, "users", uid);
  const userSnap = await getDoc(userRef);
  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  }
  return null;
}

export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, updates);
}

/* --- Firestore Blog Posts Helper Methods --- */

export async function createBlogPost(post: Omit<BlogPost, "views" | "likesCount" | "likes" | "createdAt" | "updatedAt">): Promise<BlogPost> {
  const timestamp = new Date().toISOString();
  const newPost: BlogPost = {
    ...post,
    views: 0,
    likesCount: 0,
    likes: [],
    createdAt: timestamp,
    updatedAt: timestamp
  };

  const postRef = doc(db, "posts", newPost.id);
  await setDoc(postRef, newPost);
  return newPost;
}

export async function updateBlogPost(postId: string, updates: Partial<BlogPost>): Promise<void> {
  const postRef = doc(db, "posts", postId);
  await updateDoc(postRef, {
    ...updates,
    updatedAt: new Date().toISOString()
  });
}

export async function deleteBlogPost(postId: string): Promise<void> {
  const postRef = doc(db, "posts", postId);
  await deleteDoc(postRef);
}

export async function getBlogPost(postId: string): Promise<BlogPost | null> {
  const postRef = doc(db, "posts", postId);
  const postSnap = await getDoc(postRef);
  if (postSnap.exists()) {
    return postSnap.data() as BlogPost;
  }
  return null;
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const postsCollection = collection(db, "posts");
  // Simple retrieval & filter to handle potential index-less query situations robustly
  const q = query(postsCollection, orderBy("createdAt", "desc"));
  const querySnapshot = await getDocs(q);
  
  const posts: BlogPost[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data() as BlogPost;
    if (data.status === "published") {
      posts.push(data);
    }
  });
  return posts;
}

export async function getPostsByAuthor(authorId: string): Promise<BlogPost[]> {
  const postsCollection = collection(db, "posts");
  const q = query(postsCollection, where("authorId", "==", authorId), orderBy("createdAt", "desc"));
  const querySnapshot = await getDocs(q);
  
  const posts: BlogPost[] = [];
  querySnapshot.forEach((doc) => {
    posts.push(doc.data() as BlogPost);
  });
  return posts;
}

export async function toggleLikePost(postId: string, userId: string, isCurrentlyLiked: boolean): Promise<void> {
  const postRef = doc(db, "posts", postId);
  if (isCurrentlyLiked) {
    await updateDoc(postRef, {
      likes: arrayRemove(userId),
      likesCount: increment(-1)
    });
  } else {
    await updateDoc(postRef, {
      likes: arrayUnion(userId),
      likesCount: increment(1)
    });
  }
}

export async function incrementPostViews(postId: string): Promise<void> {
  const postRef = doc(db, "posts", postId);
  await updateDoc(postRef, {
    views: increment(1)
  });
}

/* --- Firestore Comments Helper Methods --- */

export async function addPostComment(postId: string, comment: Omit<PostComment, "createdAt">): Promise<PostComment> {
  const timestamp = new Date().toISOString();
  const newComment: PostComment = {
    ...comment,
    createdAt: timestamp
  };

  const commentRef = doc(db, "posts", postId, "comments", newComment.id);
  await setDoc(commentRef, newComment);
  return newComment;
}

export async function getPostComments(postId: string): Promise<PostComment[]> {
  const commentsCollection = collection(db, "posts", postId, "comments");
  const q = query(commentsCollection, orderBy("createdAt", "asc"));
  const querySnapshot = await getDocs(q);

  const comments: PostComment[] = [];
  querySnapshot.forEach((doc) => {
    comments.push(doc.data() as PostComment);
  });
  return comments;
}

export async function deletePostComment(postId: string, commentId: string): Promise<void> {
  const commentRef = doc(db, "posts", postId, "comments", commentId);
  await deleteDoc(commentRef);
}
