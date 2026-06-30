const socrataService = require('../services/socrataService');

async function search(req, res) {
  const result = await socrataService.searchConvocatorias(req.query);
  res.json(result);
}

module.exports = {
  search,
};
