import { Router, type Request, type Response } from 'express';
import {
  createUser,
  findUserByEmail,
  findUserById,
  toPublicUser,
  verifyPassword,
  type CreateUserInput,
} from '../users.js';

export const authRouter = Router();

function parseLoginBody(body: unknown): { email: string; password: string } | null {
  if (!body || typeof body !== 'object') {
    return null;
  }

  const record = body as Record<string, unknown>;
  const email = record.email;
  const password = record.password;

  if (typeof email !== 'string' || typeof password !== 'string') {
    return null;
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    return null;
  }

  return { email: trimmedEmail, password };
}

function parseRegisterBody(body: unknown): CreateUserInput | null {
  if (!body || typeof body !== 'object') {
    return null;
  }

  const record = body as Record<string, unknown>;
  const email = record.email;
  const password = record.password;
  const firstName = record.firstName;
  const lastName = record.lastName;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    typeof firstName !== 'string' ||
    typeof lastName !== 'string'
  ) {
    return null;
  }

  return { email, password, firstName, lastName };
}

authRouter.post('/register', async (req: Request, res: Response) => {
  const input = parseRegisterBody(req.body);
  if (!input) {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const result = await createUser(input);
  if (!result.success) {
    if (result.error === 'duplicate_email') {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  req.session.userId = result.user.id;
  res.status(201).json({ user: toPublicUser(result.user) });
});

authRouter.post('/login', async (req: Request, res: Response) => {
  const credentials = parseLoginBody(req.body);
  if (!credentials) {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const user = await findUserByEmail(credentials.email);
  if (!user || !(await verifyPassword(user, credentials.password))) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  req.session.userId = user.id;
  res.json({ user: toPublicUser(user) });
});

authRouter.get('/me', async (req: Request, res: Response) => {
  const userId = req.session.userId;
  if (userId === undefined) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  const user = await findUserById(userId);
  if (!user) {
    req.session.destroy(() => {
      res.status(401).json({ error: 'Not authenticated' });
    });
    return;
  }

  res.json({ user: toPublicUser(user) });
});

authRouter.post('/logout', (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('logName=sessionDestroyFailed, error=', err.message);
      res.status(500).json({ error: 'Logout failed' });
      return;
    }

    res.clearCookie('watchlog.sid');
    res.status(204).send();
  });
});
