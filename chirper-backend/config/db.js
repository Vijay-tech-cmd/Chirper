const mongoose = require("mongoose");

const connectDB = async () => {
  let retries = 5;
  while (retries > 0) {
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      console.log("MongoDB connected successfully");
      return;
    } catch (error) {
      retries--;
      console.error(`MongoDB connection failed: ${error.message}. Retries left: ${retries}`);
      if (retries === 0) {
        console.error("MongoDB connection failed after all retries. Server will continue but database features may not work.");
        // Don't exit - allow server to run without DB for development
        // process.exit(1);
      } else {
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds before retry
      }
    }
  }
};

module.exports = connectDB;
