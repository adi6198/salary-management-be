const countries = require('i18n-iso-countries');
// Load English locale
countries.registerLocale(require('i18n-iso-countries/langs/en.json'));

const isUUID = (value) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return typeof value === 'string' && uuidRegex.test(value);
};

const isEnum = (value, enumValues) => {
  return Array.isArray(enumValues) && enumValues.includes(value);
};

const isISO3166Country = (name) => {
  if (typeof name !== 'string') return false;
  return !!countries.getAlpha2Code(name, 'en') || countries.isValid(name);
};

const isRequired = (value) => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string' && value.trim() === '') return false;
  return true;
};

const isEmail = (value) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof value === 'string' && emailRegex.test(value);
};

module.exports = {
  isUUID,
  isEnum,
  isISO3166Country,
  isRequired,
  isEmail
};
