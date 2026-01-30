import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { SocketContext } from '../SocketContext';
import { FiSearch, FiTrendingUp, FiUserPlus, FiArrowRight } from 'react-icons/fi';
import './ExplorePages.css';

function ExplorePages() {
  const navigate = useNavigate();
  const socket = useContext(SocketContext);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [trendingHashtags, setTrendingHashtags] = useState([]);
  const [hashtagsLoading, setHashtagsLoading] = useState(true);

  useEffect(() => {
    fetchUnfollowedUsers();
    fetchTrendingHashtags();
  }, []);

  // Real-time socket listeners for explore page updates
  useEffect(() => {
    if (!socket) return;

    const handleProfileUpdated = () => {
      // Refetch unfollowed users when someone follows/unfollows
      fetchUnfollowedUsers();
    };

    const handlePostCreated = () => {
      // Refetch trending hashtags when a new post is created
      fetchTrendingHashtags();
    };

    socket.on('profile-updated', handleProfileUpdated);
    socket.on('post-created', handlePostCreated);

    return () => {
      socket.off('profile-updated', handleProfileUpdated);
      socket.off('post-created', handlePostCreated);
    };
  }, [socket]);

  const fetchUnfollowedUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5001/api/users/unfollowed', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        setUsers([]);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      setUsers([]);
      console.error('Error fetching unfollowed users:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrendingHashtags = async () => {
    setHashtagsLoading(true);
    try {
      const res = await fetch('http://localhost:5001/api/chirps/trending');
      if (!res.ok) {
        setTrendingHashtags([]);
        setHashtagsLoading(false);
        return;
      }
      const data = await res.json();
      setTrendingHashtags(Array.isArray(data) ? data : []);
    } catch (e) {
      setTrendingHashtags([]);
      console.error('Error fetching trending hashtags:', e);
    } finally {
      setHashtagsLoading(false);
    }
  };

  const handleFollow = async (userId) => {
    setFollowLoading(prev => ({ ...prev, [userId]: true }));
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/users/${userId}/follow`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setUsers(prev => prev.filter(u => u._id !== userId));
      }
    } catch {/* ignore */ }
    setFollowLoading(prev => ({ ...prev, [userId]: false }));
  };


  const handleHashtagClick = (hashtag) => {
    // Navigate to home page with hashtag search
    navigate(`/home?hashtag=${encodeURIComponent(hashtag)}`);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setSearching(false);
      fetchUnfollowedUsers();
      return;
    }
    setLoading(true);
    setSearching(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/users/search?q=${encodeURIComponent(searchTerm)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        setUsers([]);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      setUsers([]);
      console.error('Error searching users:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="explore-page-container">
      <div className="explore-page-header">
        <div className="header-info">
          <h1 className="explore-title">Explore</h1>
          <p className="explore-subtitle">Discover what's happening on campus</p>
        </div>
      </div>

      <div className="explore-content-scroll">
        <form onSubmit={handleSearch} className="explore-search-modern">
          <div className="search-input-group">
            <FiSearch className="search-icon" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search people or hashtags..."
              className="explore-search-input"
            />
          </div>
          <button type="submit" className="explore-search-btn">
            Find
          </button>
        </form>

        {/* Trending Hashtags Section */}
        <div className="trending-hashtags-section-modern">
          <h3 className="section-title">
            <FiTrendingUp /> Trending Now
          </h3>
          {hashtagsLoading ? (
            <div className="loading-state-glass">
              <div className="mini-spinner"></div>
              <p>Fetching trends...</p>
            </div>
          ) : trendingHashtags.length > 0 ? (
            <div className="hashtags-grid-modern">
              {trendingHashtags.map((hashtag, index) => (
                <div
                  key={hashtag.tag}
                  className={`hashtag-tile-glass${index < 3 ? ' trending-high' : ''}`}
                  onClick={() => handleHashtagClick(hashtag.tag)}
                >
                  <div className="tile-content">
                    <span className="tag-rank">#{index + 1}</span>
                    <span className="tag-name">#{hashtag.tag}</span>
                    <span className="tag-count">{hashtag.count} posts</span>
                  </div>
                  <FiArrowRight className="tile-arrow" />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state-glass">
              <p>No trends found. Start a conversation!</p>
            </div>
          )}
        </div>

        <div className="users-to-follow-section-modern">
          <h3 className="section-title">
            <FiUserPlus /> Connect with Students
          </h3>
          {loading ? (
            <div className="loading-state-glass">
              <div className="mini-spinner"></div>
              <p>Finding students...</p>
            </div>
          ) : (
            Array.isArray(users) && users.length === 0 ? (
              <div className="empty-state-glass">
                <p>{searching ? 'No students found.' : 'You\'re all caught up!'}</p>
              </div>
            ) : (
              <div className="users-list-modern">
                {Array.isArray(users) && users.map(user => (
                  <div key={user._id} className="user-follow-card-glass">
                    <div className="user-info-section" onClick={() => navigate(`/profile?userId=${user._id}`)}>
                      <div className="avatar-wrapper-premium">
                        <img
                          src={user.profileImage
                            ? (user.profileImage.startsWith('/uploads/')
                              ? `http://localhost:5001${user.profileImage}`
                              : user.profileImage)
                            : '/chirper-logo.png'}
                          alt="avatar"
                          className="user-avatar-modern"
                        />
                      </div>
                      <div className="user-details-modern">
                        <strong className="user-name">{user.username}</strong>
                        <span className="user-handle">@{user.username.toLowerCase()}</span>
                        {user.bio && <p className="user-bio-snippet">{user.bio}</p>}
                      </div>
                    </div>
                    <button
                      className="follow-btn-premium"
                      onClick={() => handleFollow(user._id)}
                      disabled={followLoading[user._id]}
                    >
                      {followLoading[user._id] ? '...' : 'Follow'}
                    </button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default ExplorePages;