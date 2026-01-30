import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/SignupPage';
import HomePage from './pages/HomePage';
import ExplorePages from './pages/ExplorePages';
import ClubsPage from './pages/ClubsPage';
import NotificationsPage from "./pages/NotificationsPage";
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import AIChatPage from './pages/AiChatPage';
import { SocketContext } from './SocketContext';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';

// Enhanced ProtectedRoute with token validation
function ProtectedRoute({ children }) {
  const [isValidating, setIsValidating] = useState(true);
  const [isValidToken, setIsValidToken] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const validateToken = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login', { replace: true, state: { from: window.location.pathname } });
        return;
      }

      try {
        // Simple validation by checking if the token exists and is not expired
        // For a more robust solution, implement an API endpoint that validates the token
        const payload = JSON.parse(atob(token.split('.')[1]));
        const isExpired = payload.exp * 1000 < Date.now();

        if (isExpired) {
          throw new Error('Token expired');
        }

        setIsValidToken(true);
      } catch (error) {
        console.error('Token validation failed:', error);
        localStorage.removeItem('token');
        navigate('/login', {
          replace: true,
          state: {
            from: window.location.pathname,
            error: 'Your session has expired. Please log in again.'
          }
        });
      } finally {
        setIsValidating(false);
      }
    };

    validateToken();
  }, [navigate]);

  if (isValidating) {
    return <div className="loading-container">Loading...</div>;
  }

  return isValidToken ? children : null;
}

function App() {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    let socket;

    const connectSocket = () => {
      const token = localStorage.getItem('token');
      if (!token) return null;

      const newSocket = io("http://localhost:5001", {
        query: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        timeout: 10000,
        forceNew: true,
        autoConnect: true,
      });

      newSocket.on("connect", () => {
        console.log("✅ Socket connected:", newSocket.id);
      });

      newSocket.on("disconnect", (reason) => {
        console.log("⚠️ Socket disconnected:", reason);
        if (reason === "io server disconnect") {
          // Server disconnected the socket, try to reconnect
          newSocket.connect();
        }
      });

      newSocket.on("connect_error", (error) => {
        console.error("❌ Socket connection error:", error.message);
        // If the token is invalid, clear it and redirect to login
        if (error.message === "Authentication error") {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
      });

      newSocket.on("reconnect", (attemptNumber) => {
        console.log("🔄 Socket reconnected after", attemptNumber, "attempts");
        // Re-authenticate after reconnection
        const newToken = localStorage.getItem('token');
        if (newToken) {
          newSocket.io.opts.query = { token: newToken };
        }
      });

      newSocket.on("reconnect_error", (error) => {
        console.error("❌ Socket reconnection error:", error.message);
      });

      newSocket.on("reconnect_failed", () => {
        console.error("❌ Socket reconnection failed after all attempts");
      });

      newSocket.on("authenticated", (data) => {
        console.log("✅ Socket authenticated:", data);
      });

      newSocket.on("error", (error) => {
        console.error("❌ Socket error:", error);
      });

      return newSocket;
    };

    // Initialize socket connection
    socket = connectSocket();
    setSocket(socket);

    // Cleanup function
    return () => {
      if (socket) {
        console.log("🧹 Cleaning up socket connection");
        socket.disconnect();
      }
    };
  }, []);

  return (
    <ErrorBoundary>
      <SocketContext.Provider value={socket}>
        <Router>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected routes with Layout */}
            <Route element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route path="/home" element={<HomePage />} />
              <Route path="/explore" element={<ExplorePages />} />
              <Route path="/clubs" element={<ClubsPage />} />
              <Route path="/aichat" element={<AIChatPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* Add a catch-all route for 404 errors */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </SocketContext.Provider>
    </ErrorBoundary>
  );
}

export default App;
