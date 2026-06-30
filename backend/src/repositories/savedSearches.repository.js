const { db } = require('../db/connection');

function mapSavedSearch(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    filters: JSON.parse(row.filters_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function createSavedSearch(userId, { name, filters }) {
  const result = db.prepare(`
    INSERT INTO saved_searches (user_id, name, filters_json)
    VALUES (?, ?, ?)
  `).run(userId, name, JSON.stringify(filters));

  return findByIdForUser(result.lastInsertRowid, userId);
}

function listByUser(userId) {
  return db.prepare(`
    SELECT * FROM saved_searches
    WHERE user_id = ?
    ORDER BY updated_at DESC, id DESC
  `).all(userId).map(mapSavedSearch);
}

function findByIdForUser(id, userId) {
  return mapSavedSearch(db.prepare(`
    SELECT * FROM saved_searches
    WHERE id = ? AND user_id = ?
  `).get(id, userId));
}

function deleteByIdForUser(id, userId) {
  const result = db.prepare(`
    DELETE FROM saved_searches
    WHERE id = ? AND user_id = ?
  `).run(id, userId);
  return result.changes > 0;
}

module.exports = {
  createSavedSearch,
  deleteByIdForUser,
  findByIdForUser,
  listByUser,
};
