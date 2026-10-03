import bcrypt from 'bcryptjs';

/** Demo users — same identities as the former client localStorage seed. */
export type StoredUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobileNumber?: string;
  passwordHash: string;
};

export type PublicUser = Pick<
  StoredUser,
  'id' | 'firstName' | 'lastName' | 'email' | 'mobileNumber'
>;

const users: Omit<StoredUser, 'passwordHash'>[] = [
  {
    id: 1,
    firstName: 'Arjun',
    lastName: 'Sharma',
    email: 'arjunsharma@demo.com',
  },
  {
    id: 2,
    firstName: 'Sneha',
    lastName: 'Patel',
    email: 'snehapatel@demo.com',
  },
  {
    id: 3,
    firstName: 'Ravi',
    lastName: 'Kumar',
    email: 'ravikumar@demo.com',
  },
  {
    id: 4,
    firstName: 'Priya',
    lastName: 'Singh',
    email: 'priyasingh@demo.com',
  },
  {
    id: 5,
    firstName: 'Karan',
    lastName: 'Mehta',
    email: 'karanmehta@demo.com',
  },
];

let cachedUsers: StoredUser[] | null = null;

async function demoPasswordHash(): Promise<string> {
  return bcrypt.hash('123', 10);
}

/** Load users with password hashes (computed once per process). */
export async function getStoredUsers(): Promise<StoredUser[]> {
  if (cachedUsers) {
    return cachedUsers;
  }

  const passwordHash = await demoPasswordHash();
  cachedUsers = users.map((user) => ({ ...user, passwordHash }));
  return cachedUsers;
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    ...(user.mobileNumber !== undefined && { mobileNumber: user.mobileNumber }),
  };
}

export async function findUserByEmail(
  email: string,
): Promise<StoredUser | undefined> {
  const normalized = email.trim().toLowerCase();
  const all = await getStoredUsers();
  return all.find((user) => user.email.toLowerCase() === normalized);
}

export async function verifyPassword(
  user: StoredUser,
  password: string,
): Promise<boolean> {
  return bcrypt.compare(password, user.passwordHash);
}

export async function findUserById(
  id: number,
): Promise<StoredUser | undefined> {
  const all = await getStoredUsers();
  return all.find((user) => user.id === id);
}
