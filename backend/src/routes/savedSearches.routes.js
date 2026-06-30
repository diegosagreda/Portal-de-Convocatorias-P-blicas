const express = require('express');
const savedSearchesController = require('../controllers/savedSearches.controller');
const authRequired = require('../middleware/authRequired');

const router = express.Router();

router.use(authRequired);
router.post('/', savedSearchesController.create);
router.get('/', savedSearchesController.list);
router.delete('/:id', savedSearchesController.remove);

module.exports = router;
