import bcrypt from 'bcryptjs';
import { DEMO_USER_PASSWORD, DEMO_USER_PROFILES } from './demoUsers.js';
import { getUsersCollection } from './db.js';

/** Ensures demo users exist in Mongo with passwordHash (updates Compass inserts missing hash). */
export async function seedDemoUsers(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_USER_PASSWORD, 10);
  const users = getUsersCollection();

  for (const profile of DEMO_USER_PROFILES) {
    const email = profile.email.toLowerCase();

    await users.updateOne(
      { email },
      {
        $set: {
          id: profile.id,
          firstName: profile.firstName,
          lastName: profile.lastName,
          email,
          passwordHash,
        },
      },
      { upsert: true },
    );
  }
}
