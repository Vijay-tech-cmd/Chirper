import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiLogOut, FiLock, FiBell, FiEye, FiUser, FiCheck, FiX, FiShield, FiCode } from 'react-icons/fi';
import './SettingsPage.css';

function SettingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('account');
  const [settings, setSettings] = useState({
    notifications: true,
    privateAccount: false,
    emailNotifications: true,
    pushNotifications: true,
    darkMode: false,
    emailUpdates: true,
  });
  const [saveMessage, setSaveMessage] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.id || payload._id || payload.userId);
        // Fetch user data
        fetchUserData(payload.id || payload._id || payload.userId);
      } catch (error) {
        console.error('Error parsing token:', error);
      }
    }
  }, []);

  const fetchUserData = async (userId) => {
    try {
      const res = await fetch(`http://localhost:5001/api/users/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setUserData(data);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const handleToggle = (setting) => {
    setSettings(prev => ({
      ...prev,
      [setting]: !prev[setting]
    }));
  };

  const handleSaveSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/users/${currentUserId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          settings: settings
        })
      });

      if (res.ok) {
        setSaveMessage('✅ Settings saved successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        setSaveMessage('❌ Failed to save settings');
        setTimeout(() => setSaveMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveMessage('❌ Error saving settings');
      setTimeout(() => setSaveMessage(''), 3000);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('token');
      navigate('/login');
    }
  };

  const handleDeleteAccount = () => {
    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      if (window.confirm('Type "DELETE" to confirm account deletion.')) {
        // Here you would call the API to delete the account
        localStorage.removeItem('token');
        navigate('/');
      }
    }
  };

  return (
    <div className="settings-page-container">
      <div className="settings-page-header">
        <div className="header-info">
          <h1 className="settings-title">Settings</h1>
          <p className="settings-subtitle">Manage your account and preferences</p>
        </div>
      </div>

      {/* Settings Tabs and Content */}
      <div className="settings-main-layout">
        <div className="settings-tabs-container">
          <div className="settings-tabs">
            <button
              className={`settings-tab ${activeTab === 'account' ? 'active' : ''}`}
              onClick={() => setActiveTab('account')}
              title="Account Settings"
            >
              <FiUser size={20} />
              <span>Account</span>
            </button>
            <button
              className={`settings-tab ${activeTab === 'privacy' ? 'active' : ''}`}
              onClick={() => setActiveTab('privacy')}
              title="Privacy Settings"
            >
              <FiShield size={20} />
              <span>Privacy</span>
            </button>
            <button
              className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
              onClick={() => setActiveTab('notifications')}
              title="Notification Preferences"
            >
              <FiBell size={20} />
              <span>Notifications</span>
            </button>
            <button
              className={`settings-tab ${activeTab === 'display' ? 'active' : ''}`}
              onClick={() => setActiveTab('display')}
              title="Display Preferences"
            >
              <FiEye size={20} />
              <span>Display</span>
            </button>
          </div>
        </div>

        {/* Settings Content */}
        <div className="settings-content">
          {/* Account Settings */}
          {activeTab === 'account' && (
            <div className="settings-section-glass">
              {/* Account Information */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiUser className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Account Information</h3>
                    <p>Your basic account details</p>
                  </div>
                </div>

                {userData && (
                  <div className="account-info">
                    <div className="info-group">
                      <label>Username</label>
                      <p className="info-value">{userData.username}</p>
                    </div>
                    <div className="info-group">
                      <label>Email Address</label>
                      <p className="info-value">{userData.email || 'Not set'}</p>
                    </div>
                    <div className="info-group">
                      <label>Member Since</label>
                      <p className="info-value">
                        {new Date(userData.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="settings-divider"></div>

              {/* Account Actions */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiLock className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Account Security</h3>
                    <p>Security and access settings</p>
                  </div>
                </div>

                <div className="account-actions">
                  <div className="action-item">
                    <FiLogOut size={24} className="action-icon" />
                    <div className="action-content">
                      <h4>Sign Out</h4>
                      <p>Log out of your account on this device</p>
                    </div>
                    <button className="logout-btn" onClick={handleLogout}>
                      <FiLogOut size={16} />
                      Logout
                    </button>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Danger Zone */}
              <div className="settings-card-premium danger-card">
                <div className="card-header-modern">
                  <FiX className="header-icon-glow alert" />
                  <div className="header-text">
                    <h3>Danger Zone</h3>
                    <p>Irreversible account actions</p>
                  </div>
                </div>

                <div className="danger-zone">
                  <div className="danger-item">
                    <div className="danger-content">
                      <h4>Delete Account</h4>
                      <p>Permanently delete your account and all associated data. This action cannot be undone.</p>
                    </div>
                    <button className="delete-btn" onClick={handleDeleteAccount}>
                      Delete Account
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Settings */}
          {activeTab === 'privacy' && (
            <div className="settings-section-glass">
              {/* Account Privacy */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiShield className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Account Privacy</h3>
                    <p>Visibility and activity control</p>
                  </div>
                </div>

                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Private Account</h4>
                    <p>Only approved followers can see your posts and activity</p>
                  </div>
                  <div className="setting-toggle">
                    <input
                      type="checkbox"
                      checked={settings.privateAccount}
                      onChange={() => handleToggle('privateAccount')}
                      id="privateAccount"
                    />
                    <label htmlFor="privateAccount" className="toggle-label">
                      {settings.privateAccount ? <FiCheck /> : <FiX />}
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Communication Settings */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiBell className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Communication</h3>
                    <p>Interaction and messaging</p>
                  </div>
                </div>

                <div className="privacy-options">
                  <h3>Who can message you?</h3>
                  <div className="radio-group">
                    <label>
                      <input type="radio" name="messages" value="everyone" defaultChecked />
                      <span>Everyone</span>
                    </label>
                    <label>
                      <input type="radio" name="messages" value="following" />
                      <span>People you follow</span>
                    </label>
                    <label>
                      <input type="radio" name="messages" value="followers" />
                      <span>Your followers only</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Visibility Settings */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiEye className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Visibility</h3>
                    <p>Activity status visibility</p>
                  </div>
                </div>

                <div className="privacy-options">
                  <h3>Who can see your activity?</h3>
                  <div className="radio-group">
                    <label>
                      <input type="radio" name="activity" value="public" defaultChecked />
                      <span>Everyone</span>
                    </label>
                    <label>
                      <input type="radio" name="activity" value="followers" />
                      <span>Followers only</span>
                    </label>
                    <label>
                      <input type="radio" name="activity" value="private" />
                      <span>Only me</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notification Settings */}
          {activeTab === 'notifications' && (
            <div className="settings-section-glass">
              {/* Master Notification Control */}
              <div className="settings-card-premium highlight-card">
                <div className="card-header-modern">
                  <FiBell className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Global Notifications</h3>
                    <p>Master control for all alerts</p>
                  </div>
                </div>

                <div className="setting-item highlight">
                  <div className="setting-info">
                    <h4>Enable All Notifications</h4>
                    <p>Turn all notifications on or off at once</p>
                  </div>
                  <div className="setting-toggle">
                    <input
                      type="checkbox"
                      checked={settings.notifications}
                      onChange={() => handleToggle('notifications')}
                      id="notifications"
                    />
                    <label htmlFor="notifications" className="toggle-label">
                      {settings.notifications ? <FiCheck /> : <FiX />}
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Notification Channels */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiBell className="header-icon-glow dimmed" />
                  <div className="header-text">
                    <h3>Notification Channels</h3>
                    <p>Where you receive alerts</p>
                  </div>
                </div>

                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Email Notifications</h4>
                    <p>Receive important notifications via email</p>
                  </div>
                  <div className="setting-toggle">
                    <input
                      type="checkbox"
                      checked={settings.emailNotifications}
                      onChange={() => handleToggle('emailNotifications')}
                      id="emailNotifications"
                      disabled={!settings.notifications}
                    />
                    <label htmlFor="emailNotifications" className="toggle-label">
                      {settings.emailNotifications ? <FiCheck /> : <FiX />}
                    </label>
                  </div>
                </div>

                <div className="settings-divider-light"></div>

                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Push Notifications</h4>
                    <p>Receive browser push notifications for instant alerts</p>
                  </div>
                  <div className="setting-toggle">
                    <input
                      type="checkbox"
                      checked={settings.pushNotifications}
                      onChange={() => handleToggle('pushNotifications')}
                      id="pushNotifications"
                      disabled={!settings.notifications}
                    />
                    <label htmlFor="pushNotifications" className="toggle-label">
                      {settings.pushNotifications ? <FiCheck /> : <FiX />}
                    </label>
                  </div>
                </div>

                <div className="settings-divider-light"></div>

                <div className="setting-item">
                  <div className="setting-info">
                    <h4>Email Updates</h4>
                    <p>Receive product updates, tips, and news</p>
                  </div>
                  <div className="setting-toggle">
                    <input
                      type="checkbox"
                      checked={settings.emailUpdates}
                      onChange={() => handleToggle('emailUpdates')}
                      id="emailUpdates"
                    />
                    <label htmlFor="emailUpdates" className="toggle-label">
                      {settings.emailUpdates ? <FiCheck /> : <FiX />}
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Event-Based Notifications */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiCheck className="header-icon-glow dimmed" />
                  <div className="header-text">
                    <h3>Activity Alerts</h3>
                    <p>Interactions you get notified about</p>
                  </div>
                </div>

                <div className="notification-types">
                  <div className="checkbox-group">
                    <label>
                      <input type="checkbox" defaultChecked />
                      <span>New followers</span>
                    </label>
                    <label>
                      <input type="checkbox" defaultChecked />
                      <span>Likes on your posts</span>
                    </label>
                    <label>
                      <input type="checkbox" defaultChecked />
                      <span>Comments on your posts</span>
                    </label>
                    <label>
                      <input type="checkbox" defaultChecked />
                      <span>Mentions (@mentions)</span>
                    </label>
                    <label>
                      <input type="checkbox" defaultChecked />
                      <span>Direct messages</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Display Settings */}
          {activeTab === 'display' && (
            <div className="settings-section-glass">
              {/* Theme Settings */}
              <div className="settings-card-premium highlight-card">
                <div className="card-header-modern">
                  <FiEye className="header-icon-glow" />
                  <div className="header-text">
                    <h3>Theme & UI</h3>
                    <p>Personalize your experience</p>
                  </div>
                </div>

                <div className="setting-item highlight">
                  <div className="setting-info">
                    <h4>Dark Mode</h4>
                    <p>Use dark theme for a comfortable viewing experience at any time</p>
                  </div>
                  <div className="setting-toggle">
                    <input
                      type="checkbox"
                      checked={settings.darkMode}
                      onChange={() => handleToggle('darkMode')}
                      id="darkMode"
                    />
                    <label htmlFor="darkMode" className="toggle-label">
                      {settings.darkMode ? <FiCheck /> : <FiX />}
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Text & Font Settings */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiCode className="header-icon-glow dimmed" />
                  <div className="header-text">
                    <h3>Typography</h3>
                    <p>Font size and readability</p>
                  </div>
                </div>

                <div className="font-settings">
                  <div className="font-size-container">
                    <h3>Text Size</h3>
                    <div className="font-size-options">
                      <button className="font-size-btn small" title="Small text">A</button>
                      <button className="font-size-btn medium active" title="Medium text (Default)">A</button>
                      <button className="font-size-btn large" title="Large text">A</button>
                    </div>
                    <p className="font-size-label">Small | Medium (Default) | Large</p>
                  </div>
                </div>
              </div>

              <div className="settings-divider"></div>

              {/* Language Settings */}
              <div className="settings-card-premium">
                <div className="card-header-modern">
                  <FiShield className="header-icon-glow dimmed" />
                  <div className="header-text">
                    <h3>Locale</h3>
                    <p>Language and regional settings</p>
                  </div>
                </div>

                <div className="language-settings">
                  <div className="language-select-container">
                    <label htmlFor="language-select">Display Language</label>
                    <select id="language-select" className="language-select">
                      <option>English (US)</option>
                      <option>English (UK)</option>
                      <option>Español (Spanish)</option>
                      <option>Français (French)</option>
                      <option>Deutsch (German)</option>
                      <option>中文 (Chinese)</option>
                      <option>日本語 (Japanese)</option>
                      <option>한국어 (Korean)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Save Button and Message */}
          <div className="settings-footer">
            <button className="save-btn" onClick={handleSaveSettings}>
              Save Settings
            </button>
            {saveMessage && <div className="save-message">{saveMessage}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
