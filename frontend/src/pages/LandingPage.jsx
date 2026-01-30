import React, { useEffect, useState } from 'react';
import './LandingPage.css';
import { useNavigate } from 'react-router-dom';

function LandingPage() {
  const navigate = useNavigate();
  const [showLogo, setShowLogo] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLogo(false);
    }, 1500); // Optimized duration for modern feel
    return () => clearTimeout(timer);
  }, []);

  const handleLogin = () => {
    navigate('/login');
  };

  const handleRegister = () => {
    navigate('/register');
  };

  return (
    <div className={`landing-wrapper${showLogo ? ' landing-bg-black' : ''}`}>
      {showLogo ? (
        <div className="landing-logo-reveal-wrapper">
          <div className="reveal-container">
            <div className="ethereal-flare"></div>
            <img src="/logo-updated.png" alt="Chirper" className="premium-reveal-logo" />
          </div>
        </div>
      ) : (
        <div className="landing-left">
          <h1 className="landing-title">Welcome to <span>Chirper</span></h1>
          <p className="landing-subtitle">
            Chirper is a campus-exclusive microblogging platform where students, faculty, and clubs can
            collaborate, share updates, and engage in a focused academic network.
          </p>
          <p className="cta-message">Choose an option to get started:</p>
          <div className="button-group">
            <button onClick={handleLogin} className="cta-button">Log In</button>
            <button onClick={handleRegister} className="cta-button outline">Sign Up</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
