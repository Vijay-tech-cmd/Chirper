import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import './NotificationsPage.css';

const socket = io('http://localhost:5000');

function formatTime(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('http://localhost:5000/api/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => setNotifications(Array.isArray(data) ? data : []));

    socket.on('connect', () => {
      console.log('Socket connected');
      const userId = JSON.parse(atob(token.split('.')[1])).id;
      socket.emit('register-user', userId);
    });

    socket.on('receive-notification', (notif) =>
      setNotifications(prev => [notif, ...prev])
    );

    return () => socket.off('receive-notification');
  }, []);

  const handleAction = (id, action) => {
    const token = localStorage.getItem('token');
    const url = `http://localhost:5000/api/notifications/${id}` + (action ? `/${action}` : '');
    fetch(url, {
      method: action === 'archive' ? 'PUT' : 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }).then(res => {
      if (res.ok) {
        setNotifications(prev =>
          prev.filter(n => n._id !== id) // archive or delete both remove for simplicity
        );
      }
    });
  };

  return (
    <div className="notifications-container">
      <header>
        <button onClick={() => navigate('/home')} className="back-button">← Back</button>
        <h2>Notifications</h2>
      </header>

      <div className="notifications-list">
        {notifications.length === 0
          ? <p className="empty-msg">No notifications yet.</p>
          : notifications.map(n => (
            <div key={n._id} className={`notif-item ${n.isRead ? '' : 'unread'}`}>
              <div className="notif-content">
                <strong>{n.fromUser.username}</strong>
                {n.type === 'follow' && ' started following you'}
                {n.type === 'like' && ' liked your post'}
                {n.type === 'comment' && ' commented on your post'}
                <span className="notif-time">{formatTime(n.createdAt)}</span>
              </div>
              <div className="notif-actions">
                <button onClick={() => handleAction(n._id)}>Delete</button>
              </div>
            </div>
          ))
        }
      </div>
    </div>
  );
}
