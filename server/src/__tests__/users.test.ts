import { describe, expect, it } from 'vitest';
import {
  findUserByEmail,
  toPublicUser,
  verifyPassword,
} from '../users.js';

describe('users', () => {
  it('findUserByEmail matches demo user case-insensitively', async () => {
    const user = await findUserByEmail('ArjunSharma@demo.com');
    expect(user?.email).toBe('arjunsharma@demo.com');
  });

  it('verifyPassword accepts demo password 123', async () => {
    const user = await findUserByEmail('arjunsharma@demo.com');
    expect(user).toBeDefined();
    if (!user) {
      return;
    }

    expect(await verifyPassword(user, '123')).toBe(true);
    expect(await verifyPassword(user, 'wrong')).toBe(false);
  });

  it('toPublicUser omits password hash', async () => {
    const user = await findUserByEmail('arjunsharma@demo.com');
    expect(user).toBeDefined();
    if (!user) {
      return;
    }

    expect(toPublicUser(user)).toEqual({
      id: 1,
      firstName: 'Arjun',
      lastName: 'Sharma',
      email: 'arjunsharma@demo.com',
    });
    expect('passwordHash' in toPublicUser(user)).toBe(false);
  });
});
