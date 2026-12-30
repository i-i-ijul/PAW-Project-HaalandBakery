const express = require('express');
const router = express.Router();

const apiRoutes = require('./api');
const webRoutes = require('./web');
const chatRoutes = require('./chatRoutes');

router.use('/api', apiRoutes);
router.use('/chat', chatRoutes);
router.use('/', webRoutes);

module.exports = router;
