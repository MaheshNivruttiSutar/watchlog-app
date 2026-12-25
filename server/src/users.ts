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

export type CreateUserInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

export type ParsedCreateUserInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

export type CreateUserResult =
  | { success: true; user: StoredUser }
  | { success: false; error: 'duplicate_email' | 'invalid_input' };

/** Validates and normalizes signup fields (no I/O). */
export function parseCreateUserInput(
  input: CreateUserInput,
): ParsedCreateUserInput | null {
  const email = normalizeEmail(input.email);
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const password = input.password;

  if (!email || !password || !firstName || !lastName) {
    return null;
  }

  return { email, password, firstName, lastName };
}

async function allocateNextUserId(): Promise<number> {
  const [latest] = await getUsersCollection()
    .find()
    .sort({ id: -1 })
    .limit(1)
    .toArray();

  return (latest?.id ?? 0) + 1;
}

export async function createUser(
  input: CreateUserInput,
): Promise<CreateUserResult> {
  const parsed = parseCreateUserInput(input);
  if (!parsed) {
    return { success: false, error: 'invalid_input' };
  }

  const existing = await findUserByEmail(parsed.email);
  if (existing) {
    return { success: false, error: 'duplicate_email' };
  }

  const passwordHash = await bcrypt.hash(parsed.password, 10);
  const id = await allocateNextUserId();

  const document: UserDocument = {
    id,
    firstName: parsed.firstName,
    lastName: parsed.lastName,
    email: parsed.email,
    passwordHash,
  };

  await getUsersCollection().insertOne(document);

  return { success: true, user: documentToStoredUser(document) };
}
