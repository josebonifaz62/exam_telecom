const env = require('./config/env');
const db = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await db.testConnection();
    console.log('[PostgreSQL] Conexión verificada correctamente.');
  } catch (error) {
    console.warn('[PostgreSQL] Aún no disponible al iniciar:', error.message);
  }

  const server = app.listen(env.port, () => {
    console.log(`[ITManager API] Servidor escuchando en el puerto ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[ITManager API] Recibida señal ${signal}. Cerrando servidor...`);
    server.close(async () => {
      await db.pool.end().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
