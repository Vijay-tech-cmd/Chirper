import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  FiX,
  FiBell,
  FiMessageCircle
} from 'react-icons/fi';
import {
  FaUserCircle,
  FaRegComment,
  FaRetweet,
  FaRegShareSquare,
  FaRobot,
  FaHeart,
  FaRegHeart,
  FaHome,
  FaCompass,
  FaUsers
} from 'react-icons/fa';
import { BsThreeDots, BsCardImage, BsEmojiSmile } from 'react-icons/bs';
import { defaultPosts } from './defaultPosts';
import Sidebar from '../components/Sidebar';
import { SocketContext } from '../SocketContext';
import './HomePage.css';

// Helper function to format time
const timeAgo = (dateString) => {
  if (!dateString) return 'Just now';
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
    second: 1
  };

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return interval === 1 ? `1 ${unit} ago` : `${interval} ${unit}s ago`;
    }
  }
  return 'Just now';
};

const getCurrentUserId = () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.userId;
  } catch (error) {
    console.error('Error getting user ID:', error);
    return null;
  }
};

function HomePage() {
  const navigate = useNavigate();
  const socket = useContext(SocketContext);
  const { refreshTrigger } = useOutletContext() || {};
  const [posts, setPosts] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [error, setError] = useState('');
  const [currentUserId] = useState(() => getCurrentUserId());

  // Fetch posts
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await fetch('http://localhost:5001/api/chirps/public');
        const data = await res.json();
        setPosts(Array.isArray(data) ? data : defaultPosts);
      } catch (err) {
        console.error('Error fetching posts:', err);
        setError('Failed to load posts. Using default posts instead.');
        setPosts(defaultPosts);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPosts();
  }, [refreshTrigger]);

  // Real-time socket listeners for posts
  useEffect(() => {
    if (!socket) {
      console.log("❌ Socket not available in HomePage");
      return;
    }

    console.log("✅ Setting up socket listeners in HomePage");

    const handlePostCreated = (newPost) => {
      console.log("🎉 New post created via socket:", newPost);

      // Ensure the post has the required fields for rendering
      if (newPost && newPost._id) {
        // Add new post to the top of the feed with default empty arrays
        const enrichedPost = {
          ...newPost,
          likes: newPost.likes || [],
          comments: newPost.comments || [],
          media: newPost.media || []
        };
        setPosts(prevPosts => [enrichedPost, ...prevPosts]);
        console.log("✅ Post added to feed:", enrichedPost);
      } else {
        console.warn("⚠️ Invalid post data received:", newPost);
      }
    };

    const handlePostDeleted = (data) => {
      console.log("🗑️ Post deleted via socket:", data);
      // Remove deleted post from feed
      setPosts(prevPosts => prevPosts.filter(post => post._id !== data.postId));
    };

    const handlePostLiked = (data) => {
      console.log("❤️ Post liked via socket:", data);
      // Update likes on a post
      setPosts(prevPosts =>
        prevPosts.map(post =>
          post._id === data.postId
            ? { ...post, likes: data.likes }
            : post
        )
      );
    };

    const handleCommentAdded = (data) => {
      console.log("💬 Comment added via socket:", data);
      // Update comment count on a post
      setPosts(prevPosts =>
        prevPosts.map(post =>
          post._id === data.postId
            ? { ...post, comments: data.comments }
            : post
        )
      );
    };

    socket.on('post-created', handlePostCreated);
    socket.on('post-deleted', handlePostDeleted);
    socket.on('post-liked', handlePostLiked);
    socket.on('comment-added', handleCommentAdded);

    return () => {
      console.log("🧹 Cleaning up socket listeners in HomePage");
      socket.off('post-created', handlePostCreated);
      socket.off('post-deleted', handlePostDeleted);
      socket.off('post-liked', handlePostLiked);
      socket.off('comment-added', handleCommentAdded);
    };
  }, [socket]);

  const handleLike = async (postId) => {
    if (!postId) return;

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const res = await fetch(`http://localhost:5001/api/chirps/${postId}/like`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      if (!res.ok) {
        throw new Error('Failed to like post');
      }

      // Optimistic UI update
      setPosts(prevPosts =>
        prevPosts.map(post => {
          if (post._id === postId || post.id === postId) {
            const isLiked = post.likes?.includes?.(currentUserId);
            return {
              ...post,
              likes: isLiked
                ? post.likes.filter(id => id !== currentUserId)
                : [...(post.likes || []), currentUserId]
            };
          }
          return post;
        })
      );

    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert optimistic update on error
      const posts = await fetch('http://localhost:5001/api/chirps/public').then(res => res.json());
      setPosts(Array.isArray(posts) ? posts : []);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    setDeletingPostId(postId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/chirps/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        // Refresh posts after deletion
        const newPosts = await fetch('http://localhost:5001/api/chirps/public').then(res => res.json());
        setPosts(Array.isArray(newPosts) ? newPosts : []);
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      setError('Failed to delete post');
    } finally {
      setDeletingPostId(null);
    }
  };

  const [following, setFollowing] = useState([]);
  const [unfollowLoading, setUnfollowLoading] = useState({});
  const [commentText, setCommentText] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [loadingComments, setLoadingComments] = useState({});



  useEffect(() => {
    const fetchFollowing = async () => {
      if (!currentUserId) return;
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5001/api/users/${currentUserId}/connections`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setFollowing(data.following?.map(u => u._id) || []);
      } catch {
        setFollowing([]);
      }
    };
    fetchFollowing();
  }, [currentUserId]);

  const handleUnfollow = async (userId) => {
    setUnfollowLoading(prev => ({ ...prev, [userId]: true }));
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/users/${userId}/follow`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setFollowing(prev => prev.filter(id => id !== userId));
      }
    } catch {/* ignore */ }
    setUnfollowLoading(prev => ({ ...prev, [userId]: false }));
  };

  const handleFollow = async (userId) => {
    setUnfollowLoading(prev => ({ ...prev, [userId]: true }));
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/users/${userId}/follow`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setFollowing(prev => [...prev, userId]);
      }
    } catch {/* ignore */ }
    setUnfollowLoading(prev => ({ ...prev, [userId]: false }));
  };

  const handleComment = async (postId) => {
    const text = commentText[postId];
    if (!text) return;

    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5001/api/comments/${postId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text }),
      });
      setCommentText((prev) => ({ ...prev, [postId]: '' }));
      fetchComments(postId);
    } catch {
      // ignore
    }
  };

  const fetchComments = async (postId) => {
    setLoadingComments((prev) => ({ ...prev, [postId]: true }));
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/chirps/${postId}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setCommentsData((prev) => ({ ...prev, [postId]: data }));
    } catch {
      setCommentsData((prev) => ({ ...prev, [postId]: [] }));
    } finally {
      setLoadingComments((prev) => ({ ...prev, [postId]: false }));
    }
  };




  return (
    <div className="home-page-container">
      <div className='page-title'>
        <h2 >Home</h2>
      </div>

      {/* <div className="tweet-box">
        <textarea
          placeholder="What's happening on campus?"
          rows="3"
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
        />
        <div className="tweet-box-footer">
          <div className="tweet-box-actions-left">
            <label htmlFor="media-upload" title="Upload image/video" className="media-upload-label">+</label>
            <input id="media-upload" type="file" style={{ display: 'none' }} onChange={(e) => setMediaFile(e.target.files[0])} />
            {mediaFile && (
              <span className="file-preview-name">
                {mediaFile.name}
                <button onClick={() => setMediaFile(null)} className="remove-file-btn">×</button>
              </span>
            )}
          </div>
          <div className="tweet-box-actions-left">
            <button className="post-btn ai-write-btn" onClick={handleWriteWithAI}>AI Write</button>
            <button className="post-btn" onClick={handlePost} disabled={isPosting}>{isPosting ? 'Posting...' : 'Post'}</button>
          </div>
        </div>
      </div> */}

      <div className="feed">
        {error && (
          <div className="error-container">
            <div className="error-message">
              <p>{error}</p>
              <button onClick={() => setError('')} className="retry-button">
                Try Again
              </button>
            </div>
          </div>
        )}
        {isLoading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Gathering latest chirps...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <p>No chirps yet. Be the first to start the conversation!</p>
          </div>
        ) : (
          posts.map((post) => {
            const liked = post.likes?.includes(currentUserId);
            const isFollowing = post.user?._id && following.includes(post.user._id);
            const isSelf = post.user?._id === currentUserId;

            return (
              <div className="post-card" key={post._id || post.id}>
                <div className="post-header">
                  <div className="post-author-info" onClick={() => post.user?._id && navigate(`/profile?userId=${post.user._id}`)}>
                    <FaUserCircle className="avatar" />
                    <div className="author-details">
                      <strong>{post.user?.username || post.author?.name || 'Anonymous'}</strong>
                      <span className="post-timestamp">{timeAgo(post.createdAt)}</span>
                    </div>
                  </div>

                  <div className="post-header-actions">
                    {!isSelf && (
                      <button
                        className={`follow-btn ${isFollowing ? 'unfollow' : ''}`}
                        onClick={() => isFollowing ? handleUnfollow(post.user._id) : handleFollow(post.user._id)}
                        disabled={unfollowLoading[post.user._id]}
                      >
                        {unfollowLoading[post.user._id] ? '...' : (isFollowing ? 'Following' : 'Follow')}
                      </button>
                    )}
                    {isSelf && (
                      <button
                        className="delete-post-btn"
                        onClick={() => handleDeletePost(post._id || post.id)}
                        disabled={deletingPostId === (post._id || post.id)}
                      >
                        {deletingPostId === (post._id || post.id) ? '...' : '×'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="post-main-content">
                  <p className="post-content">{post.text || post.content}</p>
                  {Array.isArray(post.media) && post.media.length > 0 && (
                    <div className="post-media-grid">
                      {post.media.map((url, idx) => {
                        const isImage = url.match(/\.(jpg|jpeg|png|gif|webp)$/i);
                        const isVideo = url.match(/\.(mp4|webm|ogg)$/i);
                        const src = url.startsWith('http') ? url : `http://localhost:5001${url}`;
                        if (isImage) {
                          return <img key={idx} src={src} alt="" className="post-media-img" />;
                        } else if (isVideo) {
                          return <video key={idx} src={src} controls className="post-media-video" />;
                        }
                        return null;
                      })}
                    </div>
                  )}
                </div>

                <div className="post-actions">
                  <span onClick={() => handleLike(post._id || post.id)} className={liked ? 'liked' : ''}>
                    {liked ? <FaHeart /> : <FaRegHeart />} {post.likes?.length || 0}
                  </span>
                  <span onClick={() => setOpenComments((prev) => ({ ...prev, [post._id || post.id]: !prev[post._id || post.id] }))}>
                    <FaRegComment /> {post.comments?.length || 0}
                  </span>
                </div>

                {openComments[post._id || post.id] && (
                  <div className="comments-drawer">
                    <div className="comment-input-area">
                      <input
                        type="text"
                        placeholder="Chirp your reply..."
                        value={commentText[post._id || post.id] || ''}
                        onChange={(e) => setCommentText({ ...commentText, [post._id || post.id]: e.target.value })}
                        onKeyPress={(e) => e.key === 'Enter' && handleComment(post._id || post.id)}
                      />
                      <button onClick={() => handleComment(post._id || post.id)}>Reply</button>
                    </div>

                    <div className="comments-list">
                      {loadingComments[post._id || post.id] ? (
                        <div className="mini-spinner"></div>
                      ) : (
                        commentsData[post._id || post.id]?.map(c => (
                          <div key={c._id} className="comment-item">
                            <strong>{c.user?.username}</strong>
                            <p>{c.text}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default HomePage;