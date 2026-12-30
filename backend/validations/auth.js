const Joi = require('joi');

const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(254).required();
const username = Joi.string().trim().min(3).max(40).pattern(/^[\w.-]+$/).required()
  .messages({ 'string.pattern.base': 'Use letters, numbers, dots, underscores or hyphens for your username.' });

const schemas = {
  register: Joi.object({ username, email, password: Joi.string().min(8).max(128).required() }),
  // Older accounts may use credentials that predate the registration rules.
  login: Joi.object({ username: Joi.string().required(), password: Joi.string().required() }),
  profile: Joi.object({
    email: email.optional(),
    fullName: Joi.string().trim().max(80).allow('').pattern(/^[^<>]+$/),
    phone: Joi.string().trim().allow('').pattern(/^\+?[0-9]{7,15}$/)
      .messages({ 'string.pattern.base': 'Enter 7 to 15 digits, optionally starting with +.' }),
  }).min(1),
};

module.exports = function validateAuth(action) {
  return (req, res, next) => {
    const { value, error } = schemas[action].required().validate(req.body, { abortEarly: false });
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ success: false, message: errors[0], errors });
    }
    req.body = value;
    next();
  };
};
