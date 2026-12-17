const express = require('express');
const { getPublicStats, getPublicDrives } = require('../controllers/publicController');

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/drives', getPublicDrives);

module.exports = router;
