
/**
 * IBTU E-Commerce Backend
 * server.js
 *
 * Loads environment variables, tests the database connection,
 * and starts the Express HTTP server.
 */

require('dotenv').config();

const app = require('./src/app');
const { testConnection } = require('./src/config/database');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  console.log('');
  console.log('Starting IBTU E-Commerce API...');
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('');

  try {
    // Test the database connection before accepting traffic
    const dbOk = await testConnection();

    if (!dbOk && process.env.NODE_ENV === 'production') {
      throw new Error('Database is unavailable.');
    }

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log('');
      console.log(`IBTU API server is running on port ${PORT}`);
      console.log(`Health check: /api/health`);
      console.log(`DB health: /api/health/db`);
      console.log('');
    });

    // Handle unexpected server errors
    server.on('error', (error) => {
      console.error('Server startup error:', error);
      process.exit(1);
    });

  } catch (error) {
    console.error('Cannot start IBTU API:', error.message);
    process.exit(1);
  }
};

startServer();
