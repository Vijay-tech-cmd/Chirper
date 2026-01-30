import React, { useState, useEffect, useContext } from 'react';
import './ProfilePage.css'; // Add this for custom styles
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { SocketContext } from '../SocketContext';
import { FiMapPin, FiLink, FiCalendar, FiEdit2, FiLogOut, FiArrowLeft } from 'react-icons/fi';

// Helper to get current user ID from JWT
function getCurrentUserId() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id || payload._id || payload.userId;
  } catch {
    return null;
  }
}

const dummyUser = {
  username: 'johndoe',
  profileImage: '',
  bio: 'Student at Campus',
  location: 'New York',
  website: 'https://johndoe.com',
};

const ProfilePage = ({ userId: propUserId }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const socket = useContext(SocketContext);
  const params = new URLSearchParams(location.search);
  const queryUserId = params.get('userId');
  const currentUserId = getCurrentUserId();
  const userId = propUserId || queryUserId || currentUserId;
  const isOwnProfile = !propUserId && (!queryUserId || queryUserId === currentUserId);
  const [user, setUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState({ ...dummyUser });
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followRequestInProgress, setFollowRequestInProgress] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');
      if (!userId) {
        setError('Not logged in.');
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`http://localhost:5001/api/users/${userId}`);
        if (!res.ok) throw new Error('Failed to fetch profile');
        const data = await res.json();
        setUser(data);

        // Check if current user is following this user
        if (!isOwnProfile && currentUserId) {
          setIsFollowing(data.followers && data.followers.some(follower =>
            follower === currentUserId || (typeof follower === 'object' && follower._id === currentUserId)
          ));
        }

        // Fetch user posts after profile loads
        fetchUserPosts(userId);
      } catch {
        setError('Could not load profile.');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
    // eslint-disable-next-line
  }, [userId]);

  // Refetch own profile every 2 seconds when viewing it to get updated follow counts
  useEffect(() => {
    if (!isOwnProfile) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:5001/api/users/${userId}`);
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        }
      } catch {
        // ignore
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isOwnProfile, userId]);

  // Real-time socket listener for profile updates (follows/unfollows)
  useEffect(() => {
    if (!socket) return;

    const handleProfileUpdated = (data) => {
      // Update the current user's profile if their followers changed
      if (data.userId === userId) {
        setUser(prevUser => ({
          ...prevUser,
          followers: data.followers,
          following: data.following
        }));
      }

      // Update follow state if we're on someone else's profile
      if (data.userId === userId && currentUserId) {
        const isCurrentUserFollowing = data.followers?.some(follower =>
          follower === currentUserId || (typeof follower === 'object' && follower._id === currentUserId)
        );
        setIsFollowing(isCurrentUserFollowing || false);
      }
    };

    const handlePostCreated = (data) => {
      // If a post is created by this user, add it to their posts
      if (data.user._id === userId) {
        setUserPosts(prevPosts => [data, ...prevPosts]);
      }
    };

    const handlePostDeleted = (data) => {
      // Remove deleted post from user's posts
      setUserPosts(prevPosts => prevPosts.filter(post => post._id !== data.postId));
    };

    socket.on('profile-updated', handleProfileUpdated);
    socket.on('post-created', handlePostCreated);
    socket.on('post-deleted', handlePostDeleted);

    return () => {
      socket.off('profile-updated', handleProfileUpdated);
      socket.off('post-created', handlePostCreated);
      socket.off('post-deleted', handlePostDeleted);
    };
  }, [socket, userId, currentUserId]);

  const fetchUserPosts = async (userId) => {
    setPostsLoading(true);
    setPostsError('');
    try {
      const res = await fetch(`http://localhost:5001/api/users/${userId}/chirps`);
      if (!res.ok) throw new Error('Failed to fetch posts');
      const data = await res.json();
      setUserPosts(data);
    } catch {
      setPostsError('Could not load posts.');
    } finally {
      setPostsLoading(false);
    }
  };

  const handleEditClick = () => {
    setEditData({ ...user });
    setImagePreview(user.profileImage);
    setShowEditModal(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setEditData((prev) => ({ ...prev, profileImage: file }));
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');
    const token = localStorage.getItem('token');
    try {
      // 1. Update bio/location/website
      const res = await fetch('http://localhost:5001/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bio: editData.bio,
          location: editData.location,
          website: editData.website,
        }),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      // 2. Upload image if changed and is a File
      if (editData.profileImage && editData.profileImage instanceof File) {
        const formData = new FormData();
        formData.append('image', editData.profileImage);
        const imgRes = await fetch('http://localhost:5001/api/users/profile-image', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });
        if (!imgRes.ok) throw new Error('Failed to upload image');
      }
      // 3. Re-fetch user profile to get latest info and image
      const userId = getCurrentUserId();
      const profileRes = await fetch(`http://localhost:5001/api/users/${userId}`);
      const profileData = await profileRes.json();
      setUser(profileData);
      setShowEditModal(false);
    } catch {
      setSaveError('Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = async (postId) => {
    setDeletingPostId(postId);
    setDeleteError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/chirps/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete post');
      setUserPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch {
      setDeleteError('Could not delete post.');
    } finally {
      setDeletingPostId(null);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleFollowToggle = async () => {
    // Prevent multiple simultaneous requests
    if (followRequestInProgress) return;

    setFollowLoading(true);
    setFollowRequestInProgress(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/users/${userId}/follow`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        // Update the following status based on server response
        setIsFollowing(data.isFollowing);

        // Refetch the viewed user's profile to get accurate follower count
        const profileRes = await fetch(`http://localhost:5001/api/users/${userId}`);
        if (profileRes.ok) {
          const updatedUser = await profileRes.json();
          setUser(updatedUser);
        }

        // Also refetch current user's profile to update their following count
        if (currentUserId) {
          const currentUserRes = await fetch(`http://localhost:5001/api/users/${currentUserId}`);
          if (currentUserRes.ok) {
            // Silently update current user's following count (no need to display it on this page)
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setFollowLoading(false);
      setFollowRequestInProgress(false);
    }
  };

  if (loading) return <div style={{ color: '#00d2ff', textAlign: 'center', marginTop: 40 }}>Loading profile...</div>;
  if (error) return <div style={{ color: '#ff4d4f', textAlign: 'center', marginTop: 40 }}>{error}</div>;
  if (!user) return null;

  return (
    <>
      <div className="profile-container">
        <div className="profile-page-header">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <FiArrowLeft />
          </button>
          <div className="header-info">
            <h1>{user.username}</h1>
            <span className="post-count">{userPosts.length} Posts</span>
          </div>
        </div>

        <div className="profile-banner">
          {/* We could allow user to upload banner, but for now a nice gradient */}
          <div className="banner-gradient"></div>
        </div>

        <div className="profile-card">
          <div className="profile-main-info">
            <div className="profile-image-section">
              <div className="profile-image-wrapper">
                {user.profileImage ? (
                  <img
                    src={
                      user.profileImage.startsWith('/uploads/')
                        ? `http://localhost:5001${user.profileImage}`
                        : user.profileImage
                    }
                    alt="Profile"
                    className="profile-image"
                  />
                ) : (
                  <div className="profile-placeholder">
                    {user.username[0].toUpperCase()}
                  </div>
                )}
              </div>

              <div className="profile-actions-wrapper">
                {isOwnProfile ? (
                  <div className="profile-actions">
                    <button onClick={handleEditClick} className="edit-profile-btn">
                      <FiEdit2 /> Edit Profile
                    </button>
                    <button onClick={handleLogout} className="logout-icon-btn" title="Logout">
                      <FiLogOut />
                    </button>
                  </div>
                ) : (
                  <div className="profile-actions">
                    <button
                      onClick={handleFollowToggle}
                      disabled={followLoading || followRequestInProgress}
                      className={isFollowing ? "unfollow-btn-modern" : "follow-btn-modern"}
                    >
                      {followLoading ? '...' : isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="profile-content">
              <div className="profile-names">
                <h2>{user.username}</h2>
                <span className="user-handle">@{user.username.toLowerCase()}</span>
              </div>

              {user.bio && <p className="profile-bio">{user.bio}</p>}

              <div className="profile-metadata">
                {user.location && (
                  <span className="meta-item">
                    <FiMapPin /> {user.location}
                  </span>
                )}
                {user.website && (
                  <span className="meta-item">
                    <FiLink />
                    <a href={user.website.startsWith('http') ? user.website : `https://${user.website}`}
                      target="_blank"
                      rel="noopener noreferrer">
                      {user.website.replace(/^https?:\/\//, '')}
                    </a>
                  </span>
                )}
                <span className="meta-item">
                  <FiCalendar /> Joined {new Date(user.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
              </div>

              <div className="profile-stats-modern">
                <div className="stat-item">
                  <span className="stat-value">{user.following?.length || 0}</span>
                  <span className="stat-label">Following</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{user.followers?.length || 0}</span>
                  <span className="stat-label">Followers</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile Modal */}
        {showEditModal && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>Edit Profile</h3>
              <input
                type="text"
                name="bio"
                value={editData.bio}
                onChange={handleInputChange}
                placeholder="Bio"
                className="modal-input"
              />
              <input
                type="text"
                name="location"
                value={editData.location}
                onChange={handleInputChange}
                placeholder="Location"
                className="modal-input"
              />
              <input
                type="text"
                name="website"
                value={editData.website}
                onChange={handleInputChange}
                placeholder="Website"
                className="modal-input"
              />
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="modal-input"
              />
              {imagePreview && (
                <img
                  src={
                    typeof imagePreview === 'string' && imagePreview.startsWith('/uploads/')
                      ? `http://localhost:5001${imagePreview}`
                      : imagePreview
                  }
                  alt="Preview"
                  className="modal-preview"
                />
              )}
              {saveError && <div className="modal-error">{saveError}</div>}
              <div className="modal-actions">
                <button onClick={handleSave} className="modal-btn" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button onClick={() => setShowEditModal(false)} className="modal-btn cancel">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Posts Section */}
        <div className="posts-section">
          <h3>Posts</h3>
          {postsLoading ? (
            <p style={{ color: '#00d2ff' }}>Loading posts...</p>
          ) : postsError ? (
            <p style={{ color: '#ff4d4f' }}>{postsError}</p>
          ) : userPosts.length === 0 ? (
            <p style={{ color: '#bbb' }}>No posts yet.</p>
          ) : (
            <div className="posts-list">
              {userPosts.map((post) => (
                <div key={post._id} className="post-card">
                  <div className="post-header">
                    <span className="post-username">{user.username}</span>
                    <span className="post-date">{new Date(post.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="post-content">{post.text}</p>
                  {post.media && post.media.length > 0 && (
                    <div className="post-media">
                      {post.media.map((mediaUrl, idx) => (
                        <img
                          key={idx}
                          src={mediaUrl.startsWith('/uploads/') ? `http://localhost:5001${mediaUrl}` : mediaUrl}
                          alt="media"
                          className="post-img"
                        />
                      ))}
                    </div>
                  )}
                  {isOwnProfile && (
                    <button
                      onClick={() => handleDeletePost(post._id)}
                      disabled={deletingPostId === post._id}
                      className="delete-btn"
                    >
                      {deletingPostId === post._id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                  {deleteError && deletingPostId === post._id && (
                    <p style={{ color: '#ff4d4f', marginTop: 8 }}>{deleteError}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ProfilePage;