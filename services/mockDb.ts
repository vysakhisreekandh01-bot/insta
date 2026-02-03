
import { User, Post, Notification, Comment } from '../types';

const STORAGE_KEY = 'instagem_db_v1';

const INITIAL_USERS: User[] = [
  {
    id: 'u1',
    username: 'johndoe',
    fullName: 'John Doe',
    profilePicture: 'https://picsum.photos/id/64/200/200',
    bio: 'Traveler & Photographer 📸 Exploring the world one pixel at a time.',
    followers: ['u2'],
    following: ['u2']
  },
  {
    id: 'u2',
    username: 'travel_jane',
    fullName: 'Jane Smith',
    profilePicture: 'https://picsum.photos/id/65/200/200',
    bio: 'Life is a journey. 🏔️ Adventurer based in NYC.',
    followers: ['u1'],
    following: ['u1']
  }
];

const INITIAL_POSTS: Post[] = [
  {
    id: 'p1',
    userId: 'u1',
    username: 'johndoe',
    userImage: 'https://picsum.photos/id/64/200/200',
    imageUrl: 'https://picsum.photos/id/10/800/800',
    caption: 'Chasing sunsets in the mountains. ✨ #nature #travel',
    likes: ['u2'],
    comments: [
      { id: 'c1', userId: 'u2', username: 'travel_jane', text: 'Beautiful shot!', createdAt: new Date().toISOString() }
    ],
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 'p2',
    userId: 'u2',
    username: 'travel_jane',
    userImage: 'https://picsum.photos/id/65/200/200',
    imageUrl: 'https://picsum.photos/id/20/800/800',
    caption: 'The quiet before the storm. ☕',
    likes: [],
    comments: [],
    createdAt: new Date(Date.now() - 7200000).toISOString()
  }
];

interface DB {
  currentUser: User | null;
  users: User[];
  posts: Post[];
  notifications: Notification[];
}

class MockDB {
  private db: DB;

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      this.db = JSON.parse(saved);
    } else {
      this.db = {
        currentUser: INITIAL_USERS[0],
        users: INITIAL_USERS,
        posts: INITIAL_POSTS,
        notifications: []
      };
      this.save();
    }
  }

  private save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
  }

  getCurrentUser() { return this.db.currentUser; }
  
  getUsers() { return this.db.users; }
  
  getPosts() { 
    return [...this.db.posts].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ); 
  }

  getNotifications() { return this.db.notifications; }

  login(username: string) {
    const user = this.db.users.find(u => u.username === username);
    if (user) {
      this.db.currentUser = user;
      this.save();
      return user;
    }
    return null;
  }

  createPost(post: Omit<Post, 'id' | 'createdAt'>) {
    const newPost: Post = {
      ...post,
      id: 'p' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    this.db.posts.push(newPost);
    this.save();
    return newPost;
  }

  toggleLike(postId: string, userId: string) {
    const post = this.db.posts.find(p => p.id === postId);
    if (post) {
      const idx = post.likes.indexOf(userId);
      if (idx > -1) {
        post.likes.splice(idx, 1);
      } else {
        post.likes.push(userId);
        // Create notification
        if (post.userId !== userId) {
            this.createNotification({
                type: 'like',
                fromUserId: userId,
                fromUsername: this.db.users.find(u => u.id === userId)?.username || 'Someone',
                fromUserImage: this.db.users.find(u => u.id === userId)?.profilePicture || '',
                postId: post.id
            });
        }
      }
      this.save();
    }
  }

  addComment(postId: string, comment: Omit<Comment, 'id' | 'createdAt'>) {
    const post = this.db.posts.find(p => p.id === postId);
    if (post) {
      const newComment = {
        ...comment,
        id: 'c' + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString()
      };
      post.comments.push(newComment);
      
      if (post.userId !== comment.userId) {
        this.createNotification({
            type: 'comment',
            fromUserId: comment.userId,
            fromUsername: comment.username,
            fromUserImage: this.db.users.find(u => u.id === comment.userId)?.profilePicture || '',
            postId: post.id
        });
      }

      this.save();
    }
  }

  toggleFollow(targetUserId: string, currentUserId: string) {
    const target = this.db.users.find(u => u.id === targetUserId);
    const me = this.db.users.find(u => u.id === currentUserId);
    
    if (target && me) {
      const idx = me.following.indexOf(targetUserId);
      if (idx > -1) {
        me.following.splice(idx, 1);
        target.followers.splice(target.followers.indexOf(currentUserId), 1);
      } else {
        me.following.push(targetUserId);
        target.followers.push(currentUserId);
        this.createNotification({
            type: 'follow',
            fromUserId: currentUserId,
            fromUsername: me.username,
            fromUserImage: me.profilePicture
        });
      }
      this.save();
    }
  }

  private createNotification(notif: Omit<Notification, 'id' | 'createdAt'>) {
    this.db.notifications.unshift({
        ...notif,
        id: 'n' + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString()
    });
  }

  clearNotifications() {
      this.db.notifications = [];
      this.save();
  }
}

export const db = new MockDB();
