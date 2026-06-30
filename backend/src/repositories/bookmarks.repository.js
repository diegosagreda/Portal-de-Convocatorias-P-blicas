const { db } = require('../db/connection');

function mapBookmark(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    externalId: row.external_id,
    title: row.title,
    entityName: row.entity_name,
    status: row.status,
    processDate: row.process_date,
    amount: row.amount,
    sourceUrl: row.source_url,
    raw: JSON.parse(row.raw_json),
    createdAt: row.created_at,
  };
}

function createBookmark(userId, bookmark) {
  const result = db.prepare(`
    INSERT INTO bookmarks (
      user_id,
      external_id,
      title,
      entity_name,
      status,
      process_date,
      amount,
      source_url,
      raw_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    bookmark.externalId,
    bookmark.title || null,
    bookmark.entityName || null,
    bookmark.status || null,
    bookmark.processDate || null,
    bookmark.amount == null ? null : String(bookmark.amount),
    bookmark.sourceUrl || null,
    JSON.stringify(bookmark.raw || bookmark)
  );

  return findByIdForUser(result.lastInsertRowid, userId);
}

function listByUser(userId) {
  return db.prepare(`
    SELECT * FROM bookmarks
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(userId).map(mapBookmark);
}

function findByIdForUser(id, userId) {
  return mapBookmark(db.prepare(`
    SELECT * FROM bookmarks
    WHERE id = ? AND user_id = ?
  `).get(id, userId));
}

function findByExternalIdForUser(externalId, userId) {
  return mapBookmark(db.prepare(`
    SELECT * FROM bookmarks
    WHERE external_id = ? AND user_id = ?
  `).get(externalId, userId));
}

function deleteByIdForUser(id, userId) {
  const result = db.prepare(`
    DELETE FROM bookmarks
    WHERE id = ? AND user_id = ?
  `).run(id, userId);
  return result.changes > 0;
}

module.exports = {
  createBookmark,
  deleteByIdForUser,
  findByExternalIdForUser,
  findByIdForUser,
  listByUser,
};
