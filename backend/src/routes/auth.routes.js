const express = require('express');
const authController = require('../controllers/auth.controller');
const authRequired = require('../middleware/authRequired');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.post('/register', asyncHandler(authController.register));
router.post('/login', asyncHandler(authController.login));
router.get('/me', authRequired, authController.me);

module.exports = router;
