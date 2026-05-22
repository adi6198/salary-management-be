const { generateToken, verifyToken } = require('../../../src/utils/jwt');

describe('JWT Utility', () => {
  it('should generate a token and verify it successfully', () => {
    const payload = { userId: '12345', role: 'HR_MANAGER' };
    const token = generateToken(payload);
    
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    
    const decoded = verifyToken(token);
    expect(decoded).toBeDefined();
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.role).toBe(payload.role);
  });

  it('should throw an error for an invalid token', () => {
    expect(() => verifyToken('invalid.token.here')).toThrow();
  });
});
