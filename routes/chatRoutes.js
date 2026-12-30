const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

router.get('/', (req, res) => {
  res.render('chat/index', { title: 'Chatbot' });
});

// Keep the existing widget endpoint and API alias.
router.post('/api/chat', chatController.handleChat);

module.exports = router;
