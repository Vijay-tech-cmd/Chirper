import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  FiBell, FiSettings, FiHome, FiCompass, FiUsers, FiUser
} from 'react-icons/fi';
import { BsRobot } from 'react-icons/bs';

function Sidebar({ onOpenTweetModal }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/home') return location.pathname === '/home';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon-wrapper">
          <img src="/logo-updated.png" alt="Chirper Logo" className="logo-img" />
        </div>
        <span className="logo-text">Chirper</span>
      </div>

      <nav className="nav-list">
        <div
          className={`nav-item ${isActive('/home') ? 'active' : ''}`}
          onClick={() => navigate('/home')}
        >
          <div className="nav-icon-wrapper"><FiHome /></div>
          <span>Feed</span>
        </div>
        <div
          className={`nav-item ${isActive('/explore') ? 'active' : ''}`}
          onClick={() => navigate('/explore')}
        >
          <div className="nav-icon-wrapper"><FiCompass /></div>
          <span>Discover</span>
        </div>
        <div
          className={`nav-item ${isActive('/notifications') ? 'active' : ''}`}
          onClick={() => navigate('/notifications')}
        >
          <div className="nav-icon-wrapper">
            <FiBell />
            <div className="notif-dot"></div>
          </div>
          <span>Alerts</span>
        </div>
        <div
          className={`nav-item ${isActive('/clubs') ? 'active' : ''}`}
          onClick={() => navigate('/clubs')}
        >
          <div className="nav-icon-wrapper"><FiUsers /></div>
          <span>Communities</span>
        </div>
        <div
          className={`nav-item ${isActive('/profile') ? 'active' : ''}`}
          onClick={() => navigate('/profile')}
        >
          <div className="nav-icon-wrapper"><FiUser /></div>
          <span>My Profile</span>
        </div>
        {/* <div className="nav-item ai-nav-item" onClick={onToggleAi}>
          <div className="nav-icon-wrapper ai-pulse-icon">
            <BsRobot />
          </div>
          <span>AI Assistant</span>
        </div> */}
        <div
          className={`nav-item ${isActive('/settings') ? 'active' : ''}`}
          onClick={() => navigate('/settings')}
        >
          <div className="nav-icon-wrapper"><FiSettings /></div>
          <span>Settings</span>
        </div>
      </nav>

      <div className="sidebar-footer">
        <button className="post-trigger-btn" onClick={onOpenTweetModal}>New Post</button>
      </div>
    </aside>
  );
}

export default Sidebar;
