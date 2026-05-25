const {
  isUUID,
  isEnum,
  isISO3166Country,
  isRequired,
  isEmail
} = require('../../../src/validators/common.validator');

describe('Common Validator Utilities', () => {
  describe('isUUID', () => {
    it('should validate correct UUID v4', () => {
      expect(isUUID('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
    });

    it('should invalidate incorrect UUIDs', () => {
      expect(isUUID('not-a-uuid')).toBe(false);
      expect(isUUID('')).toBe(false);
    });
  });

  describe('isEnum', () => {
    it('should validate values in enum list', () => {
      expect(isEnum('MALE', ['MALE', 'FEMALE'])).toBe(true);
    });

    it('should invalidate values not in enum list', () => {
      expect(isEnum('OTHER_VAL', ['MALE', 'FEMALE'])).toBe(false);
    });
  });

  describe('isISO3166Country', () => {
    it('should validate proper ISO 2-character country codes', () => {
      expect(isISO3166Country('IN')).toBe(true);
      expect(isISO3166Country('US')).toBe(true);
      expect(isISO3166Country('GB')).toBe(true);
    });

    it('should invalidate country names or invalid codes', () => {
      expect(isISO3166Country('India')).toBe(false);
      expect(isISO3166Country('United States')).toBe(false);
      expect(isISO3166Country('USA')).toBe(false);
      expect(isISO3166Country('XX')).toBe(false);
      expect(isISO3166Country('')).toBe(false);
    });
  });

  describe('isRequired', () => {
    it('should validate present values', () => {
      expect(isRequired('hello')).toBe(true);
      expect(isRequired(0)).toBe(true);
      expect(isRequired(false)).toBe(true);
    });

    it('should invalidate missing values', () => {
      expect(isRequired(null)).toBe(false);
      expect(isRequired(undefined)).toBe(false);
      expect(isRequired('')).toBe(false);
      expect(isRequired('   ')).toBe(false);
    });
  });

  describe('isEmail', () => {
    it('should validate format correct emails', () => {
      expect(isEmail('test@company.com')).toBe(true);
      expect(isEmail('admin.user+test@domain.co.uk')).toBe(true);
    });

    it('should invalidate incorrect email formats', () => {
      expect(isEmail('testcompany.com')).toBe(false);
      expect(isEmail('test@')).toBe(false);
      expect(isEmail('@company.com')).toBe(false);
    });
  });
});
