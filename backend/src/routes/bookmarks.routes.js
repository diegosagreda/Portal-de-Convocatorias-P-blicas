const express = require('express');
const bookmarksController = require('../controllers/bookmarks.controller');
const authRequired = require('../middleware/authRequired');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.use(authRequired);
router.post('/', bookmarksController.create);
router.get('/', bookmarksController.list);
router.delete('/:id', bookmarksController.remove);

module.exports = router;
