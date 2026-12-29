const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { verifyToken, isSuperAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', getSettings);
router.put('/', verifyToken, isSuperAdmin, updateSettings);

module.exports = router;
