import { useState, useEffect, useRef } from "react";
import Sidebar from "../components/Sidebar";
import "./AiChatPage.css";

export default function ChatBot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const messagesEndRef = useRef(null);
  // const navigate = useNavigate();

  const STORAGE_KEY = "chirperbot-messages-v2";

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    const loadMessages = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setMessages(parsed);
        }
      } catch (e) {
        console.error("Corrupted messages:", e);
        localStorage.removeItem(STORAGE_KEY);
      } finally {
        setIsLoaded(true);
      }
    };
    loadMessages();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {
      console.error("Saving failed:", e);
    }
  }, [messages, isLoaded]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMessage = { role: "user", content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: newMessages,
        }),
      });

      const data = await res.json();
      const reply = data.choices?.[0]?.message;

      if (reply) {
        setMessages([...newMessages, reply]);
      } else {
        throw new Error("Empty AI response");
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages([...newMessages, {
        role: "assistant",
        content: "⚠ Sorry, I'm having trouble connecting right now. Please try again later."
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const debugStorage = () => {
    console.log("Debug Messages:", messages);
    console.log("Storage:", localStorage.getItem(STORAGE_KEY));
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <div className="chat-header">
        <div className="header-left">
          <h2>AI Chat Assistant</h2>
        </div>
        <div className="header-buttons">
          {messages.length > 0 && (
            <button onClick={clearChat} className="clear-btn">🗑 Clear Chat</button>
          )}
          <button onClick={debugStorage} className="debug-btn">🐛</button>
        </div>
      </div>

      <div className="messages">
        {messages.length === 0 && !loading && (
          <div className="welcome-message">
            <h3>👋 Welcome to AI Chat!</h3>
            <p>Start a conversation with your AI assistant.</p>
            {!isLoaded && <div>🔄 Loading messages...</div>}
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            <strong>{msg.role === "user" ? "You" : "AI Assistant"}:</strong>
            <div className="message-content">{msg.content}</div>
          </div>
        ))}

        {loading && (
          <div className="message assistant">
            <strong>AI Assistant:</strong>
            <div className="message-content">
              <span className="typing-indicator">
                <span className="dot" />
                <span className="dot" />
                <span className="dot" />
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="input-box">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message here..."
          disabled={loading}
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
        >
          {loading ? "⏳" : "Send"}
        </button>
      </div>
    </>
  );
}
