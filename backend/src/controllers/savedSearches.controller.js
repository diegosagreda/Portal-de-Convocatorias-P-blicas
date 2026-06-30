const savedSearchesRepository = require('../repositories/savedSearches.repository');
const AppError = require('../utils/AppError');
const { assertObject, assertRequiredString, sanitizeFilters } = require('../utils/validators');

function list(req, res) {
  res.json({ data: savedSearchesRepository.listByUser(req.user.id) });
}

function create(req, res) {
  const name = assertRequiredString(req.body.name, 'name');
  const filtersInput = assertObject(req.body.filters, 'filters');
  const filters = sanitizeFilters(filtersInput);

  const savedSearch = savedSearchesRepository.createSavedSearch(req.user.id, {
    name,
    filters,
  });

  res.status(201).json({ savedSearch });
}

function remove(req, res) {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id) || id < 1) {
    throw new AppError('id de búsqueda guardada inválido', 400, 'VALIDATION_ERROR', { field: 'id' });
  }

  const deleted = savedSearchesRepository.deleteByIdForUser(id, req.user.id);
  if (!deleted) {
    throw new AppError('Búsqueda guardada no encontrada', 404, 'SAVED_SEARCH_NOT_FOUND');
  }

  res.status(204).send();
}

module.exports = {
  create,
  list,
  remove,
};
