
import React, { useState, useEffect, useCallback } from 'react';
import { Page, User, Post, Notification } from './types';
import { db } from './services/mockDb';
import { generateCaption } from './services/geminiService';
import { HomeIcon, ExploreIcon, CreateIcon, HeartIcon, CommentIcon, BookmarkIcon, ShareIcon, SparkleIcon } from './components/Icons';

// Sub-components
// Explicitly type Navbar to ensure consistent prop handling
interface NavbarProps {
  activePage: Page;
  setPage: (p: Page) => void;
  user: User | null;
}

const Navbar: React.FC<NavbarProps> = ({ activePage, setPage, user }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 md:top-0 md:bottom-auto md:border-t-0 md:border-b">
    <div className="max-w-screen-md mx-auto flex justify-around items-center h-14 md:h-16 px-4">
      <div className="hidden md:block brand-font text-2xl font-bold cursor-pointer" onClick={() => setPage(Page.FEED)}>InstaGem</div>
      
      <div className="flex w-full md:w-auto justify-around md:gap-8 items-center">
        <button onClick={() => setPage(Page.FEED)} className={activePage === Page.FEED ? 'text-black' : 'text-gray-400'}><HomeIcon /></button>
        <button onClick={() => setPage(Page.EXPLORE)} className={activePage === Page.EXPLORE ? 'text-black' : 'text-gray-400'}><ExploreIcon /></button>
        <button onClick={() => setPage(Page.CREATE)} className={activePage === Page.CREATE ? 'text-black' : 'text-gray-400'}><CreateIcon /></button>
        <button onClick={() => setPage(Page.NOTIFICATIONS)} className={activePage === Page.NOTIFICATIONS ? 'text-black' : 'text-gray-400'}><HeartIcon /></button>
        <button onClick={() => setPage(Page.PROFILE)} className="w-6 h-6 rounded-full overflow-hidden border border-gray-200">
          <img src={user?.profilePicture || ''} alt="Profile" className="w-full h-full object-cover" />
        </button>
      </div>
    </div>
  </nav>
);

// Explicitly define PostCardProps and use React.FC to handle 'key' and other intrinsic attributes
interface PostCardProps {
  post: Post;
  currentUser: User | null;
  onLike: (id: string) => void;
  onComment: (id: string, text: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, currentUser, onLike, onComment }) => {
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [commentText, setCommentText] = useState('');
  const isLiked = currentUser ? post.likes.includes(currentUser.id) : false;

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim()) {
      onComment(post.id, commentText);
      setCommentText('');
      setShowCommentInput(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg mb-6 max-w-lg mx-auto overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex items-center p-3">
        <img src={post.userImage} className="w-8 h-8 rounded-full object-cover" alt={post.username} />
        <span className="ml-3 font-semibold text-sm">{post.username}</span>
      </div>
      
      {/* Image */}
      <img 
        src={post.imageUrl} 
        alt="Post" 
        className="w-full aspect-square object-cover bg-gray-100" 
        onDoubleClick={() => onLike(post.id)}
      />

      {/* Actions */}
      <div className="p-3">
        <div className="flex justify-between items-center mb-3">
          <div className="flex gap-4">
            <button onClick={() => onLike(post.id)}>
              <HeartIcon className={`w-6 h-6 transition-colors ${isLiked ? 'text-red-500 fill-red-500' : 'text-gray-700'}`} fill={isLiked ? 'currentColor' : 'none'} />
            </button>
            <button onClick={() => setShowCommentInput(!showCommentInput)}>
              <CommentIcon className="w-6 h-6 text-gray-700" />
            </button>
            <button><ShareIcon className="w-6 h-6 text-gray-700" /></button>
          </div>
          <button><BookmarkIcon className="w-6 h-6 text-gray-700" /></button>
        </div>

        {/* Info */}
        <div className="text-sm font-semibold mb-1">{post.likes.length} likes</div>
        <div className="text-sm">
          <span className="font-semibold mr-2">{post.username}</span>
          {post.caption}
        </div>

        {/* Comments */}
        {post.comments.length > 0 && (
          <div className="mt-2">
            <button className="text-gray-500 text-xs mb-1">View all {post.comments.length} comments</button>
            {post.comments.slice(-2).map(c => (
              <div key={c.id} className="text-sm">
                <span className="font-semibold mr-2">{c.username}</span>
                {c.text}
              </div>
            ))}
          </div>
        )}
        
        <div className="text-gray-400 text-[10px] uppercase mt-2">
          {new Date(post.createdAt).toLocaleDateString()}
        </div>
      </div>

      {/* Comment Input */}
      {showCommentInput && (
        <form onSubmit={handleComment} className="border-t border-gray-100 p-3 flex">
          <input 
            type="text" 
            placeholder="Add a comment..." 
            className="flex-grow text-sm outline-none"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
          />
          <button type="submit" disabled={!commentText.trim()} className="text-blue-500 font-semibold text-sm disabled:opacity-50">Post</button>
        </form>
      )}
    </div>
  );
};

export default function App() {
  const [page, setPage] = useState<Page>(Page.FEED);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Create State
  const [createImage, setCreateImage] = useState<string | null>(null);
  const [createCaption, setCreateCaption] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Load Data
  const refreshData = useCallback(() => {
    setCurrentUser(db.getCurrentUser());
    setPosts(db.getPosts());
    setNotifications(db.getNotifications());
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Actions
  const handleLike = (postId: string) => {
    if (!currentUser) return;
    db.toggleLike(postId, currentUser.id);
    refreshData();
  };

  const handleComment = (postId: string, text: string) => {
    if (!currentUser) return;
    db.addComment(postId, {
      userId: currentUser.id,
      username: currentUser.username,
      text
    });
    refreshData();
  };

  const handleCreatePost = () => {
    if (!currentUser || !createImage) return;
    db.createPost({
      userId: currentUser.id,
      username: currentUser.username,
      userImage: currentUser.profilePicture,
      imageUrl: createImage,
      caption: createCaption,
      likes: [],
      comments: []
    });
    setCreateImage(null);
    setCreateCaption('');
    setPage(Page.FEED);
    refreshData();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCreateImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAiCaption = async () => {
    if (!createImage) return;
    setIsGenerating(true);
    const caption = await generateCaption(createImage);
    setCreateCaption(caption);
    setIsGenerating(false);
  };

  const renderFeed = () => (
    <div className="pt-20 pb-20 px-4">
      {posts.map(post => (
        <PostCard key={post.id} post={post} currentUser={currentUser} onLike={handleLike} onComment={handleComment} />
      ))}
    </div>
  );

  const renderExplore = () => (
    <div className="pt-20 pb-20 px-1">
        <div className="grid grid-cols-3 gap-1 md:max-w-screen-md md:mx-auto">
            {posts.map(p => (
                <div key={p.id} className="aspect-square bg-gray-200 overflow-hidden cursor-pointer group relative">
                    <img src={p.imageUrl} className="w-full h-full object-cover" alt="" />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center text-white opacity-0 group-hover:opacity-100">
                        <div className="flex items-center gap-4 text-sm font-bold">
                            <span className="flex items-center gap-1"><HeartIcon fill="white" className="w-5 h-5"/> {p.likes.length}</span>
                            <span className="flex items-center gap-1"><CommentIcon className="w-5 h-5"/> {p.comments.length}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </div>
  );

  const renderCreate = () => (
    <div className="pt-20 pb-20 px-4 max-w-lg mx-auto">
      <h2 className="text-xl font-bold mb-6">Create New Post</h2>
      {!createImage ? (
        <div className="border-2 border-dashed border-gray-300 rounded-xl aspect-square flex flex-center items-center justify-center flex-col p-8 text-center bg-white">
          <CreateIcon className="w-12 h-12 text-gray-300 mb-4" />
          <p className="text-gray-500 mb-4">Select photos to share</p>
          <input type="file" id="fileInput" accept="image/*" className="hidden" onChange={handleFileChange} />
          <label htmlFor="fileInput" className="bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold cursor-pointer hover:bg-blue-600">Select from computer</label>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <img src={createImage} className="w-full aspect-square object-cover" alt="Preview" />
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-gray-700">Caption</label>
                <button 
                  onClick={handleAiCaption} 
                  disabled={isGenerating}
                  className="flex items-center gap-1 text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-medium hover:bg-purple-200 transition-colors disabled:opacity-50"
                >
                    <SparkleIcon className="w-3 h-3" />
                    {isGenerating ? 'Analyzing...' : 'AI Caption'}
                </button>
            </div>
            <textarea 
              className="w-full h-24 p-3 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500" 
              placeholder="Write a caption..."
              value={createCaption}
              onChange={(e) => setCreateCaption(e.target.value)}
            />
            <div className="flex gap-4 mt-6">
              <button onClick={() => setCreateImage(null)} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm font-semibold">Cancel</button>
              <button onClick={handleCreatePost} className="flex-1 py-2 bg-blue-500 text-white rounded-lg text-sm font-semibold hover:bg-blue-600">Share</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderNotifications = () => (
    <div className="pt-20 pb-20 px-4 max-w-lg mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Notifications</h2>
        <button onClick={() => { db.clearNotifications(); refreshData(); }} className="text-xs text-blue-500 font-semibold">Clear all</button>
      </div>
      {notifications.length === 0 ? (
        <div className="text-center py-20 text-gray-500">No notifications yet</div>
      ) : (
        <div className="space-y-4">
          {notifications.map(n => (
            <div key={n.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={n.fromUserImage} className="w-10 h-10 rounded-full object-cover" alt="" />
                <div className="text-sm">
                  <span className="font-bold">{n.fromUsername}</span>
                  {n.type === 'like' && ' liked your photo.'}
                  {n.type === 'comment' && ' commented on your photo.'}
                  {n.type === 'follow' && ' started following you.'}
                  <span className="block text-gray-400 text-xs mt-0.5">{new Date(n.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              {n.postId && (
                <div className="w-10 h-10 bg-gray-200 rounded overflow-hidden">
                    <img src={posts.find(p => p.id === n.postId)?.imageUrl} className="w-full h-full object-cover" alt="" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderProfile = () => {
    if (!currentUser) return null;
    const userPosts = posts.filter(p => p.userId === currentUser.id);
    return (
      <div className="pt-20 pb-20 px-4 md:max-w-screen-md md:mx-auto">
        {/* Profile Header */}
        <div className="flex items-center gap-6 mb-8 md:gap-20">
            <div className="w-20 h-20 md:w-32 md:h-32 rounded-full overflow-hidden border border-gray-200">
                <img src={currentUser.profilePicture} className="w-full h-full object-cover" alt="" />
            </div>
            <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                    <h2 className="text-xl">{currentUser.username}</h2>
                    <button className="bg-gray-100 px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors">Edit Profile</button>
                </div>
                <div className="hidden md:flex gap-10 mb-4 text-sm">
                    <div><span className="font-bold">{userPosts.length}</span> posts</div>
                    <div><span className="font-bold">{currentUser.followers.length}</span> followers</div>
                    <div><span className="font-bold">{currentUser.following.length}</span> following</div>
                </div>
                <div className="text-sm">
                    <div className="font-bold">{currentUser.fullName}</div>
                    <div className="whitespace-pre-line">{currentUser.bio}</div>
                </div>
            </div>
        </div>

        {/* Mobile Stats */}
        <div className="flex md:hidden justify-around py-4 border-t border-b border-gray-200 mb-6 text-sm text-center">
            <div><div className="font-bold">{userPosts.length}</div><div className="text-gray-500">posts</div></div>
            <div><div className="font-bold">{currentUser.followers.length}</div><div className="text-gray-500">followers</div></div>
            <div><div className="font-bold">{currentUser.following.length}</div><div className="text-gray-500">following</div></div>
        </div>

        {/* Tabs */}
        <div className="border-t border-gray-200 grid grid-cols-3 md:grid-cols-3 mb-4">
            <div className="py-3 text-center border-t-2 border-black -mt-[1px] font-semibold text-sm">POSTS</div>
            <div className="py-3 text-center text-gray-400 font-semibold text-sm">SAVED</div>
            <div className="py-3 text-center text-gray-400 font-semibold text-sm">TAGGED</div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-3 gap-1 md:gap-4">
            {userPosts.map(p => (
                <div key={p.id} className="aspect-square bg-gray-100 cursor-pointer overflow-hidden">
                    <img src={p.imageUrl} className="w-full h-full object-cover" alt="" />
                </div>
            ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <Navbar activePage={page} setPage={setPage} user={currentUser} />
      
      {/* Mobile Top Header (only on feed) */}
      {page === Page.FEED && (
        <div className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 flex justify-between items-center h-12 px-4 z-40 md:hidden">
            <div className="brand-font text-xl font-bold">InstaGem</div>
            <div className="flex gap-4">
                <HeartIcon className="w-6 h-6" />
                <ShareIcon className="w-6 h-6" />
            </div>
        </div>
      )}

      <main className="max-w-screen-md mx-auto">
        {page === Page.FEED && renderFeed()}
        {page === Page.EXPLORE && renderExplore()}
        {page === Page.CREATE && renderCreate()}
        {page === Page.NOTIFICATIONS && renderNotifications()}
        {page === Page.PROFILE && renderProfile()}
      </main>
    </div>
  );
}
