/** Public profile from the API — never includes password or hash. */
export type PublicUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobileNumber?: string;
};

/** Empty in local + Vercel rewrite; set only to call the API origin directly. */
const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const AUTH_BASE = `${API_ORIGIN}/api/auth`;

async function parseUserResponse(
  response: Response,
): Promise<PublicUser | null> {
  if (response.status === 401 || response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Auth request failed with status ${response.status}`);
  }

  const data = (await response.json()) as { user?: PublicUser };
  return data.user ?? null;
}

/** Ask the server who is logged in (HttpOnly cookie sent automatically). */
export async function getMe(): Promise<PublicUser | null> {
  const response = await fetch(`${AUTH_BASE}/me`, {
    credentials: 'include',
  });

  return parseUserResponse(response);
}

/** Returns the logged-in user on success, or null for wrong credentials. */
export async function login(
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const response = await fetch(`${AUTH_BASE}/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Login failed with status ${response.status}`);
  }

  const data = (await response.json()) as { user?: PublicUser };
  return data.user ?? null;
}

export type RegisterResult = PublicUser | 'duplicate';

/** Creates an account and session on success; duplicate email returns `'duplicate'`. */
export async function register(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
): Promise<RegisterResult> {
  const response = await fetch(`${AUTH_BASE}/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, firstName, lastName }),
  });

  if (response.status === 409) {
    return 'duplicate';
  }

  if (!response.ok) {
    throw new Error(`Register failed with status ${response.status}`);
  }

  const data = (await response.json()) as { user?: PublicUser };
  if (!data.user) {
    throw new Error('Register failed: missing user in response');
  }

  return data.user;
}

export async function logout(): Promise<void> {
  const response = await fetch(`${AUTH_BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!response.ok && response.status !== 204) {
    throw new Error(`Logout failed with status ${response.status}`);
  }
}
