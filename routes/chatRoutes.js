const express = require('express');
const router = express.Router();

const chatController = require('../controllers/chatControllers');

// Halaman chatbot
router.get('/', (req, res) => {
    res.render('chat/index', {
        title: 'Chatbot'
    });
});

// API chatbot
router.post('/api/chat', chatController.handleChat);

module.exports = router;