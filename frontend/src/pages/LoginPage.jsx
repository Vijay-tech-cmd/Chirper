import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import './LoginPage.css';

function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formTouched, setFormTouched] = useState({ email: false, password: false });
  const navigate = useNavigate();
  const location = useLocation();

  // Check for redirect message from other pages
  useEffect(() => {
    if (location.state?.error) {
      setError(location.state.error);
      // Clear the error state to avoid showing it again on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleBlur = (fieldName) => {
    setFormTouched({
      ...formTouched,
      [fieldName]: true
    });
  };

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email);

  const handleGoogleLogin = async () => {
    setError('');
    setIsLoading(true);
    try {
      // Load Google SDK
      if (!window.google) {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        document.head.appendChild(script);
      }

      // Initialize Google Sign-In
      window.google.accounts.id.initialize({
        client_id: 'YOUR_GOOGLE_CLIENT_ID', // Replace with your Google Client ID
        callback: handleGoogleCallback
      });

      window.google.accounts.id.renderButton(
        document.getElementById('google-button'),
        { theme: 'outline', size: 'large' }
      );
    } catch (error) {
      console.error('Google Login Error:', error);
      setError('Failed to initialize Google login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleCallback = async (response) => {
    setError('');
    setIsLoading(true);
    try {
      // Decode JWT response from Google
      const base64Url = response.credential.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));

      const googleData = JSON.parse(jsonPayload);

      const backendResponse = await fetch('http://localhost:5001/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          googleId: googleData.sub,
          email: googleData.email,
          username: googleData.name,
          profileImage: googleData.picture
        })
      });

      const data = await backendResponse.json();

      if (!backendResponse.ok) {
        throw new Error(data.message || 'Google login failed');
      }

      localStorage.setItem('token', data.token);
      window.location.href = window.location.origin + '/home';
    } catch (error) {
      console.error('Google Login Error:', error);
      setError(error.message || 'Failed to log in with Google');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGithubLogin = async () => {
    setError('');
    setIsLoading(true);
    try {
      // GitHub OAuth parameters
      const clientId = 'YOUR_GITHUB_CLIENT_ID'; // Replace with your GitHub Client ID
      const redirectUri = window.location.origin + '/auth/github/callback';
      const scope = 'user:email';

      const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}`;

      // Store the original page for redirect after auth
      sessionStorage.setItem('authRedirect', 'login');

      window.location.href = authUrl;
    } catch (error) {
      console.error('GitHub Login Error:', error);
      setError('Failed to initialize GitHub login');
      setIsLoading(false);
    }
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      console.log('Attempting login with:', formData.email);
      const response = await fetch('http://localhost:5001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      console.log('Login response status:', response.status);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error('Login failed:', data.message || 'Unknown error');
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      if (!data.token) {
        throw new Error('No authentication token received');
      }

      console.log('Login successful, saving token...');
      localStorage.setItem('token', data.token);

      // Define valid routes within our application
      const validRoutes = ['/home', '/explore', '/clubs', '/aichat', '/notifications', '/profile'];

      // Get the redirect path from the location state, default to '/home' if not specified or invalid
      let redirectPath = '/home';
      const fromPath = location.state?.from?.pathname;

      // Only allow redirection to valid routes
      if (fromPath && validRoutes.includes(fromPath)) {
        redirectPath = fromPath;
      }

      console.log('Redirecting to:', redirectPath);

      // Use window.location.origin to ensure we stay on the same domain
      window.location.href = window.location.origin + redirectPath;

    } catch (error) {
      console.error('Login error:', error);
      setError(error.message || 'An error occurred during login. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Check if user is already logged in (only once on mount)
  useEffect(() => {
    let isMounted = true;

    const checkToken = () => {
      const token = localStorage.getItem('token');

      if (token && isMounted) {
        // Validate token before redirecting
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          const isExpired = payload.exp * 1000 < Date.now();

          if (!isExpired) {
            console.log('User already has a valid token, redirecting to home');
            navigate('/home', { replace: true });
          } else {
            // Token expired, remove it
            localStorage.removeItem('token');
          }
        } catch {
          // Invalid token, remove it
          localStorage.removeItem('token');
        }
      }
    };

    // Only check once on mount
    checkToken();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array - only run once on mount

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-header">
          <h2>Welcome back</h2>
          <p>Log in to your Chirper account</p>
        </div>

        {error && (
          <div className="alert alert-error">
            <span className="alert-message">{error}</span>
            <button
              className="close-button"
              onClick={() => setError('')}
              aria-label="Close error message"
            >
              &times;
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className="input-wrapper">
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                onBlur={() => handleBlur('email')}
                required
                disabled={isLoading}
                className={`form-input ${formTouched.email && formData.email && !isEmailValid ? 'error' : ''} ${formTouched.email && formData.email && isEmailValid ? 'success' : ''}`}
              />
              {formTouched.email && formData.email && isEmailValid && (
                <span className="input-icon valid">✓</span>
              )}
              {formTouched.email && formData.email && !isEmailValid && (
                <span className="input-icon invalid">✕</span>
              )}
            </div>
            {formTouched.email && formData.email && !isEmailValid && (
              <p className="input-error">Please enter a valid email address</p>
            )}
          </div>

          <div className="form-group">
            <div className="password-header">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="show-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '👁 Hide' : '👁 Show'}
              </button>
            </div>
            <div className="input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                onBlur={() => handleBlur('password')}
                required
                disabled={isLoading}
                className={`form-input ${formTouched.password && formData.password ? 'filled' : ''}`}
                autoComplete="current-password"
              />
              {formTouched.password && formData.password && (
                <span className="input-icon">🔒</span>
              )}
            </div>
          </div>

          <div className="form-options">
            <label className="remember-me">
              <input type="checkbox" name="remember" />
              Remember me
            </label>
            <Link to="/forgot-password" className="forgot-password">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className={`login-button ${isLoading ? 'loading' : ''}`}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span>
                <span>Logging in...</span>
              </>
            ) : (
              'Log In'
            )}
          </button>
        </form>

        <div className="login-footer">
          <p className="signup-text">
            Don't have an account?{' '}
            <Link to="/register" className="signup-link">
              Sign up
            </Link>
          </p>

          <div className="divider">
            <span>or</span>
          </div>

          <div className="social-section">
            <p className="social-text">Or continue with</p>
            <div className="social-login-group">
              <button
                type="button"
                className="social-login google"
                title="Continue with Google"
                disabled={isLoading}
                onClick={handleGoogleLogin}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
              </button>
              <button
                type="button"
                className="social-login github"
                title="Continue with GitHub"
                disabled={isLoading}
                onClick={handleGithubLogin}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v 3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
