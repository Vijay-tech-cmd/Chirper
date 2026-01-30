import React, { useState, useRef, useEffect } from 'react';
import { FiMessageSquare, FiX, FiSend, FiMinimize2, FiZap } from 'react-icons/fi';
import { BsRobot } from 'react-icons/bs';
import './AiChatWidget.css';

// Function to render formatted text with line breaks and lists
const renderMessage = (content) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
        // Handle bullet points
        if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
            return (
                <div key={idx} style={{ marginLeft: '16px', marginTop: '4px', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                    <span>{line}</span>
                </div>
            );
        }
        // Handle empty lines
        if (!line.trim()) {
            return <div key={idx} style={{ height: '6px' }} />;
        }
        // Regular line
        return (
            <div key={idx} style={{ marginTop: '4px' }}>
                {line}
            </div>
        );
    });
};

function AiChatWidget({ isOpen, onToggle }) {
    const [messages, setMessages] = useState([{
        role: 'assistant',
        content: "👋 Hi! NECian, how may I assist you today!!"
    }]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);

    const toggleOpen = () => onToggle();

    const sendMessage = async () => {
        if (!input.trim() || isLoading) return;

        const userMsg = { role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            // Using the existing endpoint found in RightSidebar logic
            const res = await fetch('http://localhost:5001/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: 'You are a helpful campus assistant. Keep responses short and friendly.' },
                        ...messages, // history
                        userMsg
                    ],
                }),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                const errorMsg = errorData?.error || errorData?.message || `Server error: ${res.status}`;
                console.error('API Error:', errorMsg, errorData);
                throw new Error(errorMsg);
            }

            const data = await res.json();
            const reply = data.choices?.[0]?.message;

            if (reply && reply.content) {
                setMessages(prev => [...prev, reply]);
            } else {
                console.error('Invalid response format:', data);
                throw new Error('Invalid response from server');
            }
        } catch (error) {
            console.error('Error in AiChatWidget:', error);
            const errorMessage = error.message.includes('Failed to fetch')
                ? "⚠️ Backend server is not responding. Make sure the server is running on port 5001."
                : `⚠️ Error: ${error.message}`;
            setMessages(prev => [...prev, { role: 'assistant', content: errorMessage }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <div className={`ai-widget-container ${isOpen ? 'open' : ''}`}>
                {!isOpen && (
                    <button className="ai-fab" onClick={toggleOpen} title="AI Assistant">
                        <BsRobot size={32} />
                    </button>
                )}

                {isOpen && (
                    <div className="ai-chat-window">
                        <div className="ai-header">
                            <div className="ai-title">
                                <BsRobot />
                                <span>AI Assistant</span>
                            </div>
                            <div className="ai-controls">
                                <button onClick={toggleOpen}><FiMinimize2 /></button>
                            </div>
                        </div>

                        <div className="ai-messages">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`ai-message ${msg.role}`}>
                                    {msg.role === 'assistant' ? renderMessage(msg.content) : msg.content}
                                </div>
                            ))}
                            {isLoading && (
                                <div className="ai-message assistant typing">
                                    <span>●</span><span>●</span><span>●</span>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <div className="ai-input-area">
                            <input
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                placeholder="Ask about events, clubs..."
                                autoFocus
                            />
                            <button onClick={sendMessage} disabled={!input.trim() || isLoading}>
                                <FiSend />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default AiChatWidget;
