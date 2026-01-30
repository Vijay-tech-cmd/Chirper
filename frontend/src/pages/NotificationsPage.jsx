import React, { useState, useEffect, useContext } from 'react';
import { SocketContext } from '../SocketContext';
import Sidebar from '../components/Sidebar';
import {
  FiBell, FiUserPlus, FiMessageSquare, FiHeart,
  FiAtSign, FiInbox, FiTrash2, FiClock, FiCheck
} from 'react-icons/fi';
import './NotificationsPage.css';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const socket = useContext(SocketContext);

  useEffect(() => {
    fetchNotifications();

    if (socket) {
      socket.on('receive-notification', (notif) => {
        setNotifications(prev => [notif, ...prev]);
      });

      return () => socket.off('receive-notification');
    }
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5001/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  const markAsRead = async (id) => {
    try {
      await fetch(`http://localhost:5001/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error("Error marking as read:", err);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await fetch(`http://localhost:5001/api/notifications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  const archiveNotification = async (id) => {
    try {
      await fetch(`http://localhost:5001/api/notifications/${id}/archive`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, archived: true } : n));
    } catch (err) {
      console.error("Error archiving notification:", err);
    }
  };

  const filtered = notifications.filter(n => {
    if (activeTab === 'all') return !n.archived;
    if (activeTab === 'unread') return !n.isRead && !n.archived;
    if (activeTab === 'archived') return n.archived;
    return n.type === activeTab && !n.archived;
  });

  const unreadCount = notifications.filter(n => !n.isRead && !n.archived).length;

  return (
    <div className="notifications-page-container">
      <div className="notifications-page-header">
        <div className="header-content-premium">
          <div className="header-info-main">
            <h1 className="notifications-title">Notifications</h1>
            <p className="notifications-subtitle">Personalized alerts and activities</p>
          </div>
          {unreadCount > 0 && (
            <div className="unread-banner-glow">
              <FiBell className="banner-icon" />
              <span>{unreadCount} New Alerts</span>
            </div>
          )}
        </div>
      </div>

      <div className="notifications-scroll-area">
        <div className="notifications-tabs-modern">
          {['all', 'unread', 'follow', 'post', 'archived'].map(tab => (
            <button
              key={tab}
              className={`tab-modern ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'all' && <FiBell />}
              {tab === 'unread' && <FiClock />}
              {tab === 'follow' && <FiUserPlus />}
              {tab === 'post' && <FiMessageSquare />}
              {tab === 'archived' && <FiInbox />}
              <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
            </button>
          ))}
        </div>

        <div className="notifications-list-premium">
          {filtered.length === 0 ? (
            <div className="empty-state-glass">
              <div className="empty-icon-wrapper">
                <FiBell className="empty-icon-glow" />
              </div>
              <h3>All caught up!</h3>
              <p>When there's something new, you'll see it here.</p>
            </div>
          ) : (
            filtered.map(n => (
              <div key={n._id} className={`notification-card-glass ${!n.isRead ? 'unread-active' : ''}`}>
                <div className="notification-main-content">
                  <div className="notification-type-indicator">
                    {getIcon(n.type)}
                  </div>

                  <div className="notification-body" onClick={() => markAsRead(n._id)}>
                    <div className="notification-user-row">
                      <div className="mini-avatar-wrapper">
                        <img
                          src={n.user?.profileImage
                            ? (n.user.profileImage.startsWith('/uploads/')
                              ? `http://localhost:5001${n.user.profileImage}`
                              : n.user.profileImage)
                            : '/chirper-logo.png'}
                          alt="avatar"
                          className="notif-avatar"
                        />
                      </div>
                      <span className="notif-username">{n.user?.username}</span>
                    </div>

                    <p className="notif-message-text">{n.message}</p>

                    <div className="notif-meta-footer">
                      <span className="notif-time-ago">{n.timestamp}</span>
                      {!n.isRead && <span className="unread-dot-pulse" title="New notification"></span>}
                    </div>
                  </div>
                </div>

                <div className="notification-actions-premium">
                  {!n.archived && (
                    <button
                      className="action-btn-notif archive"
                      onClick={() => archiveNotification(n._id)}
                      title="Archive"
                    >
                      <FiInbox />
                    </button>
                  )}
                  <button
                    className="action-btn-notif delete"
                    onClick={() => deleteNotification(n._id)}
                    title="Delete"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const getIcon = (type) => {
  const icons = {
    follow: <FiUserPlus className="notif-type-icon follow" />,
    post: <FiMessageSquare className="notif-type-icon post" />,
    like: <FiHeart className="notif-type-icon like" />,
    mention: <FiAtSign className="notif-type-icon mention" />,
    follower: <FiCheck className="notif-type-icon follow" />
  };
  return icons[type] || <FiBell className="notif-type-icon general" />;
};

export default NotificationsPage;