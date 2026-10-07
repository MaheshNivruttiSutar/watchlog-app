import bcrypt from 'bcryptjs';
import { type UserDocument, getUsersCollection } from './db.js';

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

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function documentToStoredUser(doc: UserDocument): StoredUser {
  return {
    id: doc.id,
    firstName: doc.firstName,
    lastName: doc.lastName,
    email: doc.email,
    ...(doc.mobileNumber !== undefined && { mobileNumber: doc.mobileNumber }),
    passwordHash: doc.passwordHash,
  };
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
  const normalized = normalizeEmail(email);
  const doc = await getUsersCollection().findOne({ email: normalized });

  if (!doc?.passwordHash) {
    return undefined;
  }

  return documentToStoredUser(doc);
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
  const doc = await getUsersCollection().findOne({ id });

  if (!doc?.passwordHash) {
    return undefined;
  }

  return documentToStoredUser(doc);
}
