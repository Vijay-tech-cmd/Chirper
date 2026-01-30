const express = require("express");
const router = express.Router();
const { registerUser, loginUser, googleLogin, githubLogin, githubCallback } = require("../controllers/authController");

router.post("/register", registerUser);

router.post("/login", loginUser);

router.post("/google", googleLogin);

router.post("/github", githubLogin);

router.post("/github/callback", githubCallback);

module.exports = router;
