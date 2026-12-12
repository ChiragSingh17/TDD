const express = require('express');

const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/events', require('./eventRoutes'));

module.exports = router;
