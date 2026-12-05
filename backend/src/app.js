const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const db = require('./config/db');
const { apiLimiter } = require('./middlewares/rateLimit.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const departmentsRoutes = require('./modules/departments/departments.routes');
const categoriesRoutes = require('./modules/categories/categories.routes');
const locationsRoutes = require('./modules/locations/locations.routes');
const assetsRoutes = require('./modules/assets/assets.routes');
const assignmentsRoutes = require('./modules/assignments/assignments.routes');
const incidentsRoutes = require('./modules/incidents/incidents.routes');
const maintenanceRoutes = require('./modules/maintenance/maintenance.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const auditRoutes = require('./modules/audit/audit.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');
const reportsRoutes = require('./modules/reports/reports.routes');

const app = express();

// Trust proxy para Docker / Nginx / AWS EC2 (rate limiting e IP real)
app.set('trust proxy', 1);

// Seguridad HTTP headers
app.use(helmet());

// CORS configurado
const allowedOrigins = env.corsOrigin
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origen no permitido por política CORS.'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// Rate limiting global sobre /api
app.use('/api', apiLimiter);

// Healthcheck endpoint
app.get('/api/health', async (req, res) => {
  let dbConnected = false;
  try {
    dbConnected = await db.testConnection();
  } catch {
    dbConnected = false;
  }

  res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    status: dbConnected ? 'ok' : 'degraded',
    data: {
      service: 'ITManager API',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    }
  });
});

// Rutas modulares
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/departments', departmentsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/locations', locationsRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/assignments', assignmentsRoutes);
app.use('/api/incidents', incidentsRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);

// Manejo de rutas inexistentes y errores centralizados
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
