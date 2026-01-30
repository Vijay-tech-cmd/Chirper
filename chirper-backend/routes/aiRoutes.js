const express = require('express');
const router = express.Router();
const axios = require('axios');

// Smart Mock AI Responses - Works without API quota issues
const getMockAIResponse = (userMessage) => {
    const msg = userMessage.toLowerCase();
    
    // Smart keyword-based responses
    const responses = {
        greeting: [
            "👋 Hi there! I'm here to help with campus info, events, and club activities. What can I assist you with?",
            "🎓 Hello! How can I help you today?\n• Ask me about events\n• Learn about clubs\n• Discover activities",
            "Hey! 👋 What would you like to know about campus?"
        ],
        events: [
            "🎉 Great question! Our campus hosts many exciting events:\n\n• Tech talks and workshops\n• Sports tournaments\n• Cultural festivals\n• Club meetings\n• Guest lectures\n\nWhat type of event interests you most?",
            "We have various events throughout the year! 🎪\n\n• Weekly club meetings\n• Semester festivals\n• Guest lectures\n• Sports championships\n• Talent shows\n\nAnything specific you'd like to know?"
        ],
        clubs: [
            "🎯 We have amazing clubs for all interests:\n\n• Tech & Coding clubs\n• Sports & fitness\n• Arts & Culture\n• Academic societies\n• Social & community service\n\nWhat interests you?",
            "Join a club and connect! 🤝\n\n• Over 50+ active clubs\n• All skill levels welcome\n• Regular meetings & activities\n• Build lasting friendships\n\nWhat's your interest?"
        ],
        activities: [
            "🏃 Popular campus activities include:\n\n• Sports (basketball, soccer, volleyball)\n• Gaming tournaments\n• Hackathons\n• Talent shows\n• Movie nights\n• Study groups\n\nWhich one catches your interest?",
            "Stay active with us! 💪\n\n• Gym facilities & classes\n• Swimming pool access\n• Sports clubs & teams\n• Yoga & wellness classes\n• Outdoor adventures\n\nWhat appeals to you?"
        ],
        help: [
            "I'm here to help! 🆘 I can assist with:\n\n• Event information\n• Club details\n• Campus activities\n• General questions\n\nWhat do you need?",
            "How can I help you? 🤔\n\n• Upcoming events\n• Student clubs\n• Campus resources\n• Activities & programs\n\nI'm here for you!"
        ],
        default: [
            "That's interesting! 🤔\n\nFor more detailed information, check with the student affairs office or visit our main website.",
            "Good question! 📚\n\nYou might want to ask your club officers or check the campus bulletin board.",
            "I'd love to help more! 💡\n\nFeel free to ask about events, clubs, or campus activities!",
            "Got it! 🎓\n\nIs there anything else about campus activities or clubs I can help you with?"
        ]
    };

    // Keyword detection
    if (msg.match(/hi|hello|hey|greet|start|how are/)) return responses.greeting[Math.floor(Math.random() * responses.greeting.length)];
    if (msg.match(/event|concert|festival|seminar|talk|workshop|conference/)) return responses.events[Math.floor(Math.random() * responses.events.length)];
    if (msg.match(/club|society|organization|group|member|join/)) return responses.clubs[Math.floor(Math.random() * responses.clubs.length)];
    if (msg.match(/activity|sport|game|play|exercise|gym|fitness|dance/)) return responses.activities[Math.floor(Math.random() * responses.activities.length)];
    if (msg.match(/help|assist|support|question|problem|issue|what can/)) return responses.help[Math.floor(Math.random() * responses.help.length)];
    
    return responses.default[Math.floor(Math.random() * responses.default.length)];
};

router.post('/chat', async (req, res) => {
    const { messages } = req.body;

    console.log(`🤖 AI Request received with ${messages?.length} messages`);

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
        console.error("❌ Invalid messages format");
        return res.status(400).json({ message: 'Messages array is required and cannot be empty' });
    }

    try {
        // Get the last user message
        const lastMessage = messages.filter(m => m.role === 'user').pop();
        const userInput = lastMessage?.content || '';

        console.log(`📤 Generating response for: "${userInput}"`);

        // Generate mock response
        const aiResponse = getMockAIResponse(userInput);

        // Add slight delay to feel more natural
        await new Promise(resolve => setTimeout(resolve, 300));

        res.json({
            choices: [{
                message: {
                    role: 'assistant',
                    content: aiResponse
                }
            }]
        });

        console.log(`✅ AI Response sent successfully`);

    } catch (error) {
        console.error('❌ Error:', error.message);
        res.status(500).json({
            message: 'Error processing request',
            error: error.message
        });
    }
});

// Helper for generating tweets (if needed by other parts)
router.get('/generate-tweet', async (req, res) => {
    try {
        const response = await axios.post('https://api.openai.com/v1/chat/completions', {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Write a short, engaging campus tweet for a university social app.' }],
        }, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            },
        });
        res.json({ generatedTweet: response.data.choices[0].message.content });
    } catch (error) {
        res.status(500).json({ message: 'Failed to generate tweet' });
    }
});

module.exports = router;
