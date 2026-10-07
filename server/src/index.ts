import cors from 'cors';
import express from 'express';
import session from 'express-session';
import { config } from './config.js';
import { connectMongo } from './db.js';
import { authRouter } from './routes/auth.js';
import { seedDemoUsers } from './seedDemoUsers.js';

const app = express();

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json());

app.use(
  session({
    name: 'watchlog.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);

async function start(): Promise<void> {
  await connectMongo();
  await seedDemoUsers();

  app.listen(config.port, () => {
    console.info(
      `logName=serverStarted, port=${config.port}, clientOrigin=${config.clientOrigin}`,
    );
  });
}

start().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : 'Unknown error';
  console.error(`logName=serverStartFailed, error=${message}`);
  if (message.includes('SSL') || message.includes('tls')) {
    console.error(
      'logName=mongoConnectionHint, hints=checkAtlasNetworkAccess,urlEncodeDbPassword,tryAutoSelectFamilyOff',
    );
  }
  process.exit(1);
});
