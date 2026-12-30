// Preserve the existing Vercel entry point and local node app.js command.
const app = require('./backend/app');

if (require.main === module) require('./backend/server');

module.exports = app;
