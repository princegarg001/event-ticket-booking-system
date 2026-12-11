import { BcryptPasswordHasher } from './bcrypt-password-hasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(4);

  it('produces a salted hash that verifies against the original only', async () => {
    const digest = await hasher.hash('s3cret-password');

    expect(digest).not.toContain('s3cret-password');
    await expect(hasher.verify('s3cret-password', digest)).resolves.toBe(true);
    await expect(hasher.verify('wrong-password', digest)).resolves.toBe(false);
  });

  it('salts every hash differently', async () => {
    const [a, b] = await Promise.all([hasher.hash('same'), hasher.hash('same')]);
    expect(a).not.toBe(b);
  });
});
