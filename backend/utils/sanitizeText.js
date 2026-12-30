const sanitizeHtml = require('sanitize-html');

module.exports = function sanitizeText(value) {
  return sanitizeHtml(String(value || ''), {
    allowedTags: [],
    allowedAttributes: {}
  }).trim();
};
