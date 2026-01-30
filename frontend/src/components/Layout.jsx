import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import RightSidebar from './RightSidebar';
import TweetModal from './TweetModal';
import AiChatWidget from './AiChatWidget';
import './Layout.css';

function Layout() {
  const [isTweetModalOpen, setIsTweetModalOpen] = useState(false);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const openTweetModal = () => setIsTweetModalOpen(true);
  const closeTweetModal = () => setIsTweetModalOpen(false);
  const toggleAiChat = () => setIsAiChatOpen(prev => !prev);
  const handlePostSuccess = () => setRefreshTrigger(prev => prev + 1);

  return (
    <div className="app-layout">
      <div className="sidebar-container">
        <Sidebar
          onOpenTweetModal={openTweetModal}
          onToggleAi={toggleAiChat}
        />
      </div>
      <main className="main-content">
        <div className="content-container">
          <Outlet context={{ refreshTrigger }} />
        </div>
      </main>
      <div className="right-sidebar">
        <RightSidebar />
      </div>
      <TweetModal
        isOpen={isTweetModalOpen}
        onClose={closeTweetModal}
        onPostSuccess={handlePostSuccess}
      />
      <AiChatWidget
        isOpen={isAiChatOpen}
        onToggle={toggleAiChat}
      />
    </div>
  );
}

export default Layout;