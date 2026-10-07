import '../src/loadEnv.js';
import { MongoClient, ServerApiVersion } from 'mongodb';
import { assertMongoDnsReady, getMongoHostFromUri } from '../src/mongoUri.js';

const uri = process.env.MONGODB_URI?.trim();
if (!uri) {
  console.error('logName=requiredEnvVarMissing, envVar=MONGODB_URI');
  process.exit(1);
}

const host = getMongoHostFromUri(uri);
console.info(`logName=mongoCheckStart, host=${host ?? 'unknown'}`);

try {
  await assertMongoDnsReady(uri);
  console.info('logName=mongoDnsOk');
} catch {
  console.error(
    'Fix: Atlas → Database → Connect → copy the Node.js URI into server/.env',
  );
  process.exit(1);
}

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 15_000,
  autoSelectFamily: false,
  serverApi: { version: ServerApiVersion.v1 },
});

try {
  await client.connect();
  await client.db().command({ ping: 1 });
  console.info('logName=mongoPingOk');
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`logName=mongoConnectFailed, error=${message}`);
  if (message.includes('auth')) {
    console.error(
      'Fix: URL-encode special characters in the database user password in MONGODB_URI',
    );
  } else if (message.includes('SSL') || message.includes('tls')) {
    console.error(
      'Fix: Atlas Network Access → add your current IP; on VPN try disconnect or allow 0.0.0.0/0 for dev',
    );
  }
  process.exit(1);
} finally {
  await client.close();
}
