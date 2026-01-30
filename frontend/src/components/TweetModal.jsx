import React, { useState, useRef } from 'react';
import { FiX, FiImage, FiSmile, FiCalendar, FiMapPin } from 'react-icons/fi';
import EmojiPicker from 'emoji-picker-react';
import './TweetModal.css';

function TweetModal({ isOpen, onClose, onPostSuccess }) {
    const [tweetText, setTweetText] = useState('');
    const [isPosting, setIsPosting] = useState(false);
    const [mediaFile, setMediaFile] = useState(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [location, setLocation] = useState(null);
    const [locationLoading, setLocationLoading] = useState(false);
    const [scheduleDate, setScheduleDate] = useState('');

    // Refs
    const fileInputRef = useRef(null);
    const dateInputRef = useRef(null);

    if (!isOpen) return null;

    // --- Handlers ---

    const handleMediaClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setMediaFile(file);
        }
    };

    const handleEmojiClick = (emojiData) => {
        setTweetText(prev => prev + emojiData.emoji);
        setShowEmojiPicker(false);
    };

    const handleLocationClick = () => {
        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser");
            return;
        }
        setLocationLoading(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                // Simplified for demo: just storing coordinates or a mock city name
                // In a real app, you'd reverse geocode these coords to get "New York, USA"
                const { latitude, longitude } = position.coords;
                setLocation({ lat: latitude, lng: longitude, name: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}` });
                setLocationLoading(false);
            },
            (error) => {
                console.error("Error getting location:", error);
                alert("Unable to retrieve your location");
                setLocationLoading(false);
            }
        );
    };

    const handleScheduleClick = () => {
        dateInputRef.current?.showPicker(); // Modern API
    };

    const handleDateChange = (e) => {
        setScheduleDate(e.target.value);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!tweetText.trim() && !mediaFile) return;

        setIsPosting(true);
        try {
            const token = localStorage.getItem('token');
            const url = 'http://localhost:5001/api/chirps';

            // If media is present, use FormData
            // If not, use JSON (assuming backend handles both, or standardizes on one)
            // Based on HomePage implementation, we use JSON for text-only and FormData for media.

            let body;
            let headers = {
                'Authorization': `Bearer ${token}`,
            };

            if (mediaFile) {
                const formData = new FormData();
                formData.append('text', tweetText.trim());
                formData.append('media', mediaFile);
                if (location) formData.append('location', JSON.stringify(location));
                if (scheduleDate) formData.append('scheduledAt', new Date(scheduleDate).toISOString());
                body = formData;
                // No Content-Type header for FormData, browser sets it with boundary
            } else {
                body = JSON.stringify({
                    text: tweetText.trim(),
                    location,
                    scheduledAt: scheduleDate ? new Date(scheduleDate).toISOString() : null
                });
                headers['Content-Type'] = 'application/json';
            }

            const res = await fetch(url, {
                method: 'POST',
                headers,
                body,
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.message || 'Failed to post');
            }

            // Reset state
            setTweetText('');
            setMediaFile(null);
            setLocation(null);
            setScheduleDate('');
            setShowEmojiPicker(false);

            onPostSuccess?.();
            onClose();
        } catch (error) {
            console.error('Error posting tweet:', error);
            alert(`Error: ${error.message}`);
        } finally {
            setIsPosting(false);
        }
    };

    return (
        <div className="tweet-modal-overlay" onClick={onClose}>
            <div className="tweet-modal-content" onClick={e => e.stopPropagation()}>
                <div className="tweet-modal-header">
                    <div className="tweet-modal-title">Create Post</div>
                    <button className="close-btn" onClick={onClose}>
                        <FiX />
                    </button>
                </div>
                {scheduleDate && (
                    <span className="schedule-info">
                        Will send on {new Date(scheduleDate).toLocaleString()}
                        <button onClick={() => setScheduleDate('')} className="remove-tag-btn">×</button>
                    </span>
                )}

                <div className="tweet-modal-body">
                    <div className="user-avatar">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="User" />
                    </div>
                    <div className="tweet-input-area">
                        <textarea
                            placeholder="What's happening?"
                            value={tweetText}
                            onChange={(e) => setTweetText(e.target.value)}
                            autoFocus
                        />

                        {/* Previews */}
                        {mediaFile && (
                            <div className="media-preview-container">
                                <button className="remove-media-btn" onClick={() => setMediaFile(null)}>×</button>
                                {mediaFile.type.startsWith('video') ? (
                                    <video src={URL.createObjectURL(mediaFile)} controls />
                                ) : (
                                    <img src={URL.createObjectURL(mediaFile)} alt="Preview" />
                                )}
                            </div>
                        )}

                        {location && (
                            <div className="location-tag">
                                <FiMapPin /> {location.name}
                                <button onClick={() => setLocation(null)} className="remove-tag-btn">×</button>
                            </div>
                        )}

                        <div className="tweet-actions-row">
                            <div className="icon-actions">
                                <button title="Media" onClick={handleMediaClick}>
                                    <FiImage />
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        accept="image/*,video/*"
                                        style={{ display: 'none' }}
                                    />
                                </button>

                                <div className="emoji-wrapper">
                                    <button title="Emoji" onClick={() => setShowEmojiPicker(!showEmojiPicker)}>
                                        <FiSmile />
                                    </button>
                                    {showEmojiPicker && (
                                        <div className="emoji-picker-container">
                                            <div className="emoji-picker-overlay" onClick={() => setShowEmojiPicker(false)}></div>
                                            <EmojiPicker onEmojiClick={handleEmojiClick} width={300} height={400} />
                                        </div>
                                    )}
                                </div>

                                <button title="Schedule" onClick={handleScheduleClick} className={scheduleDate ? 'active' : ''}>
                                    <FiCalendar />
                                    <input
                                        type="datetime-local"
                                        ref={dateInputRef}
                                        onChange={handleDateChange}
                                        style={{ visibility: 'hidden', position: 'absolute', width: 0, height: 0 }}
                                    />
                                </button>

                                <button title="Location" onClick={handleLocationClick} disabled={locationLoading} className={location ? 'active' : ''}>
                                    <FiMapPin />
                                </button>
                            </div>
                            <button
                                className="tweet-submit-btn"
                                disabled={(!tweetText.trim() && !mediaFile) || isPosting}
                                onClick={handleSubmit}
                            >
                                {isPosting ? 'Posting...' : scheduleDate ? 'Schedule' : 'Post'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TweetModal;
