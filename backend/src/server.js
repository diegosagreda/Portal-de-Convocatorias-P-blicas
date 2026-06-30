const app = require('./app');
const config = require('./config');
const { initializeDatabase } = require('./db/connection');

initializeDatabase();

const server = app.listen(config.port, () => {
  console.log(`Portal de Convocatorias Públicas API escuchando en http://localhost:${config.port}`);
});

function shutdown(signal) {
  console.log(`${signal} recibido. Cerrando servidor...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
