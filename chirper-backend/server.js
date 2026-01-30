const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const jwt = require("jsonwebtoken");

// Routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const chirpRoutes = require("./routes/chirpRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const searchRoutes = require("./routes/searchRoutes");
const commentRoutes = require("./routes/commentRoutes");
const aiRoutes = require("./routes/aiRoutes");

dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.io Setup
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176", "http://localhost:5177"],
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    }
});

// Global for tracking connected users
global.connectedUsers = {};

io.on("connection", (socket) => {
    const token = socket.handshake.query.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;
            global.connectedUsers[userId] = socket.id;
            console.log(`✅ User connected: ${userId} (${socket.id})`);

            socket.on("disconnect", () => {
                delete global.connectedUsers[userId];
                console.log(`❌ User disconnected: ${userId}`);
            });
        } catch (err) {
            // Don't log if it's just a missing token or invalid during dev
        }
    }
});

app.set("io", io);

// Middlewares
app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176", "http://localhost:5177"],
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/chirper")
    .then(() => console.log("🚀 MongoDB Connected"))
    .catch((err) => console.log("❌ MongoDB Error:", err));

// Route Setup
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chirps", chirpRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/ai", aiRoutes);

// Base route
app.get("/", (req, res) => {
    res.send("Chirper API is running...");
});

// Port
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
    console.log(`🌍 Server running on port ${PORT}`);
});
