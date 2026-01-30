import React, { useState, useEffect } from 'react';
import { FiSend, FiTrash2, FiCalendar, FiMapPin } from 'react-icons/fi';
import { FaRobot, FaHashtag } from 'react-icons/fa';
import './RightSidebar.css';

const RightSidebar = () => {
    const [trending, setTrending] = useState([]);
    const events = [
        { id: 1, title: "Campus Tech Meetup", day: "15", month: "Feb", loc: "Student Center" },
        { id: 2, title: "Spring Festival 2024", day: "20", month: "Feb", loc: "Main Grounds" },
        { id: 3, title: "Career Fair", day: "25", month: "Feb", loc: "Conference Hall" }
    ];

    useEffect(() => {
        const fetchTrending = async () => {
            try {
                const res = await fetch('http://localhost:5001/api/chirps/trending');
                if (res.ok) {
                    const data = await res.json();
                    setTrending(data.slice(0, 5));
                }
            } catch (err) {
                console.error('Error fetching trending:', err);
            }
        };
        fetchTrending();
    }, []);

    return (
        <div className="right-sidebar-inner">

            <div className="rs-section trending-section">
                <div className="rs-section-title">
                    <span>Trending Now</span>
                    <FaHashtag size={14} style={{ opacity: 0.5 }} />
                </div>
                <div className="rs-trending-list">
                    {trending.length > 0 ? trending.map((t, i) => (
                        <div key={i} className="rs-trending-item">
                            <div className="rs-trend-main">
                                <span className="rs-trend-label">Trending on Campus</span>
                                <span className="rs-trend-tag">#{t.tag}</span>
                            </div>
                            <span className="rs-trend-stats">{t.count} chirps</span>
                        </div>
                    )) : (
                        <p className="rs-empty">No hot topics right now.</p>
                    )}
                </div>
            </div>

            <div className="rs-section events-section">
                <div className="rs-section-title">
                    <span>Campus Events</span>
                    <FiCalendar size={14} style={{ opacity: 0.5 }} />
                </div>
                <div className="rs-events-list">
                    {events.map((e) => (
                        <div key={e.id} className="rs-event-card">
                            <div className="rs-event-date-box">
                                <span className="rs-event-month">{e.month}</span>
                                <span className="rs-event-day">{e.day}</span>
                            </div>
                            <div className="rs-event-details">
                                <span className="rs-event-name">{e.title}</span>
                                <span className="rs-event-meta">
                                    <FiMapPin size={12} /> {e.loc}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default RightSidebar;
