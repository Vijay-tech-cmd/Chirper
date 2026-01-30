// controllers/authController.js
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Register User
exports.registerUser = async (req, res) => {
  const { username, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: "User already exists" });

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create and save user
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      authProvider: 'local'
    });

    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Register Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Login User
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find user
    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: "User not found" });

    // Check if user has password (OAuth users won't have one)
    if (!user.password) {
      return res.status(401).json({ 
        message: "Please log in with your OAuth provider" 
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials" });

    // Generate token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    // Send response
    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Login Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Google OAuth Login
exports.googleLogin = async (req, res) => {
  const { googleId, email, username, profileImage } = req.body;

  try {
    if (!googleId || !email) {
      return res.status(400).json({ message: "Invalid Google credentials" });
    }

    // Check if user exists with this Google ID
    let user = await User.findOne({ googleId });

    if (!user) {
      // Check if email is already registered
      let existingEmail = await User.findOne({ email });
      
      if (existingEmail) {
        // Link Google account to existing email
        existingEmail.googleId = googleId;
        existingEmail.authProvider = 'google';
        if (profileImage) {
          existingEmail.profileImage = profileImage;
        }
        await existingEmail.save();
        user = existingEmail;
      } else {
        // Create new user
        const newUser = new User({
          googleId,
          email,
          username: username || email.split('@')[0],
          profileImage: profileImage || '',
          authProvider: 'google'
        });

        user = await newUser.save();
      }
    } else {
      // Update profile image if provided
      if (profileImage) {
        user.profileImage = profileImage;
        await user.save();
      }
    }

    // Generate token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profileImage: user.profileImage,
      },
    });
  } catch (err) {
    console.error("Google Login Error:", err.message);
    res.status(500).json({ message: "Server error during Google login" });
  }
};

// GitHub OAuth Login
exports.githubLogin = async (req, res, customData) => {
  const data = customData || req.body;
  const { githubId, email, username, profileImage } = data;

  try {
    if (!githubId || !email) {
      return res.status(400).json({ message: "Invalid GitHub credentials" });
    }

    // Check if user exists with this GitHub ID
    let user = await User.findOne({ githubId });

    if (!user) {
      // Check if email is already registered
      let existingEmail = await User.findOne({ email });
      
      if (existingEmail) {
        // Link GitHub account to existing email
        existingEmail.githubId = githubId;
        existingEmail.authProvider = 'github';
        if (profileImage) {
          existingEmail.profileImage = profileImage;
        }
        await existingEmail.save();
        user = existingEmail;
      } else {
        // Create new user
        const newUser = new User({
          githubId,
          email,
          username: username || email.split('@')[0],
          profileImage: profileImage || '',
          authProvider: 'github'
        });

        user = await newUser.save();
      }
    } else {
      // Update profile image if provided
      if (profileImage) {
        user.profileImage = profileImage;
        await user.save();
      }
    }

    // Generate token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profileImage: user.profileImage,
      },
    });
  } catch (err) {
    console.error("GitHub Login Error:", err.message);
    res.status(500).json({ message: "Server error during GitHub login" });
  }
};

// GitHub OAuth Callback Handler
exports.githubCallback = async (req, res) => {
  const { code } = req.body;

  try {
    if (!code) {
      return res.status(400).json({ message: "No authorization code provided" });
    }

    // Exchange code for access token with GitHub
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: code
      })
    });

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return res.status(401).json({ message: "Failed to get access token from GitHub" });
    }

    // Get user profile from GitHub
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`
      }
    });

    const githubUser = await userResponse.json();

    // Get user email if not in profile
    let email = githubUser.email;
    if (!email) {
      const emailResponse = await fetch('https://api.github.com/user/emails', {
        headers: {
          'Authorization': `Bearer ${tokenData.access_token}`
        }
      });
      const emails = await emailResponse.json();
      email = emails.find(e => e.primary)?.email || emails[0]?.email;
    }

    if (!email) {
      return res.status(400).json({ message: "Could not retrieve email from GitHub" });
    }

    // Login or create user
    await exports.githubLogin(res, null, {
      githubId: githubUser.id.toString(),
      email: email,
      username: githubUser.login,
      profileImage: githubUser.avatar_url
    });
  } catch (err) {
    console.error("GitHub Callback Error:", err.message);
    res.status(500).json({ message: "Server error during GitHub callback" });
  }
};
