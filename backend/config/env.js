const path = require('node:path');

// Keep the existing root .env independent of the caller's working directory.
require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true
});
