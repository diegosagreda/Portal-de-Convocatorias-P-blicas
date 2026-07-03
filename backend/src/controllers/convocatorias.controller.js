const socrataService = require('../services/socrataService');

async function count(req, res) {
  const result = await socrataService.countConvocatorias(req.query);
  res.json(result);
}

async function search(req, res) {
  const result = await socrataService.searchConvocatorias(req.query);
  res.json(result);
}

module.exports = {
  count,
  search,
};
