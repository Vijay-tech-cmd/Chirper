import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import './ClubsPage.css';
import {
  FiUsers, FiCode, FiMusic, FiCamera, FiMonitor,
  FiBookOpen, FiActivity, FiSearch, FiPlus, FiArrowLeft
} from 'react-icons/fi';

function ClubsPage() {
  // const navigate = useNavigate();

  const [joinedClubs, setJoinedClubs] = useState(new Set(['coding-club']));
  const [joinRequests, setJoinRequests] = useState(new Set());
  const [creatingClub, setCreatingClub] = useState(false);
  const [newClubName, setNewClubName] = useState('');
  const [newClubDesc, setNewClubDesc] = useState('');

  const [clubs, setClubs] = useState([
    {
      id: 'coding-club',
      name: 'Coding Club',
      category: 'Technology',
      members: 45,
      description: 'Learn programming, build projects, and participate in hackathons together.',
      icon: <FiCode />,
      isAdmin: true
    },
    {
      id: 'music-club',
      name: 'Music Society',
      category: 'Arts',
      members: 32,
      description: 'Share your love for music, perform, and collaborate on musical projects.',
      icon: <FiMusic />
    },
    {
      id: 'photography-club',
      name: 'Photography Club',
      category: 'Arts',
      members: 28,
      description: 'Capture campus life, learn photography techniques, and showcase your work.',
      icon: <FiCamera />
    },
    {
      id: 'gaming-club',
      name: 'Gaming Club',
      category: 'Entertainment',
      members: 67,
      description: 'Compete in tournaments, share gaming experiences, and build a gaming community.',
      icon: <FiMonitor />
    },
    {
      id: 'debate-club',
      name: 'Debate Society',
      category: 'Academic',
      members: 23,
      description: 'Develop public speaking skills and engage in intellectual discussions.',
      icon: <FiBookOpen />
    },
    {
      id: 'volunteer-club',
      name: 'Volunteer Network',
      category: 'Community',
      members: 89,
      description: 'Make a difference in the community through various volunteer activities.',
      icon: <FiActivity />
    },
    {
      id: 'innovation-club',
      name: 'Innovation Hub',
      category: 'Technology',
      members: 34,
      description: 'Work on innovative projects, startups, and creative solutions.',
      icon: <FiActivity />
    }
  ]);


  const handleJoinClub = (clubId) => {
    if (joinedClubs.has(clubId)) {
      setJoinedClubs(prev => {
        const newSet = new Set(prev);
        newSet.delete(clubId);
        return newSet;
      });
    } else if (!joinRequests.has(clubId)) {
      setJoinRequests(prev => new Set(prev).add(clubId));
      setTimeout(() => {
        setJoinRequests(prev => {
          const newSet = new Set(prev);
          newSet.delete(clubId);
          return newSet;
        });
        setJoinedClubs(prev => new Set(prev).add(clubId));
      }, 3000);
    }
  };

  const handleCreateClub = () => {
    if (!newClubName || !newClubDesc) return alert('Please fill in all fields');
    const newClubId = newClubName.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
    const newClub = {
      id: newClubId,
      name: newClubName,
      category: 'Custom',
      members: 1,
      description: newClubDesc,
      icon: <FiActivity />,
      isAdmin: true
    };
    setClubs([...clubs, newClub]);
    setJoinedClubs(prev => new Set(prev).add(newClubId));
    setCreatingClub(false);
    setNewClubName('');
    setNewClubDesc('');
  };

  return (
    <>
      <div className="communities-container">
        <div className="communities-page-header">
          <div className="header-content">
            <h1 className="communities-title">Communities</h1>
            <span className="clubs-count">{clubs.length} Clubs available</span>
          </div>
          <button className="create-header-btn" onClick={() => setCreatingClub(true)}>
            <FiPlus /> Create
          </button>
        </div>

        <div className="communities-hero">
          <div className="hero-content">
            <h2>Find your tribe</h2>
            <p>From tech to arts, discover clubs that match your passion.</p>
            <div className="search-bar-modern">
              <FiSearch />
              <input type="text" placeholder="Search communities..." />
            </div>
          </div>
        </div>

        <div className="clubs-grid">
          {clubs.map((club) => {
            const isJoined = joinedClubs.has(club.id);
            const isRequested = joinRequests.has(club.id);
            return (
              <div key={club.id} className="club-card">
                <div className="club-header">
                  <div className="club-icon">{club.icon}</div>
                  <div className="club-info">
                    <h3>{club.name}</h3>
                    <p>{club.category}</p>
                  </div>
                </div>
                <p className="club-description">{club.description}</p>
                <div className="club-stats">
                  <div className="stat">
                    <FiUsers />
                    <span>{club.members} students</span>
                  </div>
                </div>
                <button
                  className={`join-button ${isJoined ? 'joined' : ''}`}
                  onClick={() => handleJoinClub(club.id)}
                  disabled={isRequested}
                >
                  {isJoined ? 'Joined' : isRequested ? 'Request Sent...' : 'Join Club'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="create-club-section-modern">
          <div className="creation-card-glass">
            <h3>Can't find a group?</h3>
            <p>Start your own community and bring people together.</p>

            {!creatingClub ? (
              <button className="create-btn-modern" onClick={() => setCreatingClub(true)}>
                <FiPlus /> New Community
              </button>
            ) : (
              <div className="creation-form-modern">
                <input
                  type="text"
                  placeholder="Name your community"
                  value={newClubName}
                  onChange={(e) => setNewClubName(e.target.value)}
                />
                <textarea
                  placeholder="What is this group about?"
                  value={newClubDesc}
                  onChange={(e) => setNewClubDesc(e.target.value)}
                />
                <div className="form-actions-modern">
                  <button onClick={handleCreateClub} className="submit-btn-modern">Create</button>
                  <button onClick={() => setCreatingClub(false)} className="cancel-btn-modern">Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default ClubsPage;
