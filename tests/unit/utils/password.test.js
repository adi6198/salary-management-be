const { hashPassword, comparePassword } = require('../../../src/utils/password');

describe('Password Utility', () => {
  it('should hash a password and verify it successfully', async () => {
    const plainText = 'mySecurePassword';
    const hash = await hashPassword(plainText);
    
    expect(hash).toBeDefined();
    expect(hash).not.toBe(plainText);
    
    const isMatch = await comparePassword(plainText, hash);
    expect(isMatch).toBe(true);
  });

  it('should fail verification with incorrect password', async () => {
    const plainText = 'mySecurePassword';
    const hash = await hashPassword(plainText);
    
    const isMatch = await comparePassword('wrongPassword', hash);
    expect(isMatch).toBe(false);
  });
});
