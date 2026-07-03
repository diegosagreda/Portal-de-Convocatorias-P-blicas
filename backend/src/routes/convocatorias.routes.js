const express = require('express');
const convocatoriasController = require('../controllers/convocatorias.controller');
const authRequired = require('../middleware/authRequired');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.get('/count', authRequired, asyncHandler(convocatoriasController.count));
router.get('/search', authRequired, asyncHandler(convocatoriasController.search));

module.exports = router;
