const express = require('express');
const authRoutes = require('./auth.routes');
const bookmarksRoutes = require('./bookmarks.routes');
const convocatoriasRoutes = require('./convocatorias.routes');
const savedSearchesRoutes = require('./savedSearches.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'portal-convocatorias-publicas-backend',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/convocatorias', convocatoriasRoutes);
router.use('/bookmarks', bookmarksRoutes);
router.use('/saved-searches', savedSearchesRoutes);

module.exports = router;
