const bookmarksRepository = require('../repositories/bookmarks.repository');
const AppError = require('../utils/AppError');
const { assertRequiredString, normalizeOptionalString } = require('../utils/validators');

function normalizeBookmarkPayload(body) {
  const source = body.convocatoria && typeof body.convocatoria === 'object' ? body.convocatoria : body;
  const externalId = assertRequiredString(source.externalId, 'externalId');

  return {
    externalId,
    title: normalizeOptionalString(source.title, 1000),
    entityName: normalizeOptionalString(source.entityName, 500),
    status: normalizeOptionalString(source.status, 250),
    processDate: normalizeOptionalString(source.processDate, 80),
    amount: source.amount == null ? null : String(source.amount),
    sourceUrl: normalizeOptionalString(source.sourceUrl, 1000),
    raw: source.raw || source,
  };
}

function list(req, res) {
  res.json({ data: bookmarksRepository.listByUser(req.user.id) });
}

function create(req, res) {
  const payload = normalizeBookmarkPayload(req.body);
  const existing = bookmarksRepository.findByExternalIdForUser(payload.externalId, req.user.id);

  if (existing) {
    throw new AppError('La convocatoria ya está guardada en bookmarks', 409, 'BOOKMARK_ALREADY_EXISTS', {
      bookmark: existing,
    });
  }

  const bookmark = bookmarksRepository.createBookmark(req.user.id, payload);
  res.status(201).json({ bookmark });
}

function remove(req, res) {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id) || id < 1) {
    throw new AppError('id de bookmark inválido', 400, 'VALIDATION_ERROR', { field: 'id' });
  }

  const deleted = bookmarksRepository.deleteByIdForUser(id, req.user.id);
  if (!deleted) {
    throw new AppError('Bookmark no encontrado', 404, 'BOOKMARK_NOT_FOUND');
  }

  res.status(204).send();
}

module.exports = {
  create,
  list,
  remove,
};
