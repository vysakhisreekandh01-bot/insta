
export interface User {
  id: string;
  username: string;
  fullName: string;
  profilePicture: string;
  bio: string;
  followers: string[]; // IDs of users following this user
  following: string[]; // IDs of users this user follows
}

export interface Post {
  id: string;
  userId: string;
  username: string;
  userImage: string;
  imageUrl: string;
  caption: string;
  likes: string[]; // User IDs who liked
  comments: Comment[];
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  username: string;
  text: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow';
  fromUserId: string;
  fromUsername: string;
  fromUserImage: string;
  postId?: string;
  createdAt: string;
}

export enum Page {
  FEED = 'FEED',
  EXPLORE = 'EXPLORE',
  CREATE = 'CREATE',
  NOTIFICATIONS = 'NOTIFICATIONS',
  PROFILE = 'PROFILE'
}
