import dns from 'node:dns/promises';

/** Extract Atlas/cluster hostname from MONGODB_URI without logging credentials. */
export function getMongoHostFromUri(uri: string): string | null {
  const match = uri.match(/@([^/?]+)/);
  return match?.[1] ?? null;
}

/**
 * Atlas `mongodb+srv` hostnames use DNS SRV records — plain `dns.lookup` often fails
 * even when the cluster is valid (same as Compass / the driver use SRV).
 */
export async function assertMongoDnsReady(uri: string): Promise<void> {
  const host = getMongoHostFromUri(uri);
  if (!host) {
    console.error('logName=mongoUriInvalid, reason=missingHost');
    throw new Error('MONGODB_URI is missing cluster hostname');
  }

  const isSrv = uri.startsWith('mongodb+srv://');

  try {
    if (isSrv) {
      await dns.resolveSrv(`_mongodb._tcp.${host}`);
    } else {
      await dns.lookup(host);
    }
  } catch {
    console.error(`logName=mongoDnsFailed, host=${host}, srv=${isSrv}`);
    throw new Error(
      `Cannot resolve MongoDB host "${host}" — copy connection string again from Atlas`,
    );
  }
}
