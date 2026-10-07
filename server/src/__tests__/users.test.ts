import bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { toPublicUser, verifyPassword, type StoredUser } from '../users.js';

describe('users', () => {
  it('verifyPassword accepts demo password 123', async () => {
    const passwordHash = await bcrypt.hash('123', 10);
    const user: StoredUser = {
      id: 1,
      firstName: 'Arjun',
      lastName: 'Sharma',
      email: 'arjunsharma@demo.com',
      passwordHash,
    };

    expect(await verifyPassword(user, '123')).toBe(true);
    expect(await verifyPassword(user, 'wrong')).toBe(false);
  });

  it('toPublicUser omits password hash', () => {
    const user: StoredUser = {
      id: 1,
      firstName: 'Arjun',
      lastName: 'Sharma',
      email: 'arjunsharma@demo.com',
      passwordHash: 'unused',
    };

    expect(toPublicUser(user)).toEqual({
      id: 1,
      firstName: 'Arjun',
      lastName: 'Sharma',
      email: 'arjunsharma@demo.com',
    });
    expect('passwordHash' in toPublicUser(user)).toBe(false);
  });
});
