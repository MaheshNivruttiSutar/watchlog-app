import {
  MongoClient,
  ServerApiVersion,
  type Collection,
  type Db,
} from 'mongodb';
import { config } from './config.js';
import { assertMongoDnsReady } from './mongoUri.js';

export type UserDocument = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobileNumber?: string;
  passwordHash: string;
};

const USERS_COLLECTION = 'users';

let client: MongoClient | null = null;
let database: Db | null = null;

function buildMongoClientOptions(): ConstructorParameters<typeof MongoClient>[1] {
  const options: ConstructorParameters<typeof MongoClient>[1] = {
    serverSelectionTimeoutMS: 15_000,
    // Node 18+ prefers IPv6; some networks/Atlas paths fail TLS over IPv6.
    autoSelectFamily: false,
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  };

  if (config.mongodbTlsAllowInvalidCertificates) {
    console.warn(
      'logName=mongoTlsInsecureEnabled, message=dev-only-insecure-tls',
    );
    options.tlsAllowInvalidCertificates = true;
  }

  return options;
}

export async function connectMongo(): Promise<void> {
  if (database) {
    return;
  }

  await assertMongoDnsReady(config.mongodbUri);

  client = new MongoClient(config.mongodbUri, buildMongoClientOptions());
  await client.connect();
  database = client.db(config.mongodbDbName);

  const users = database.collection<UserDocument>(USERS_COLLECTION);
  await users.createIndex({ email: 1 }, { unique: true });
  await users.createIndex({ id: 1 }, { unique: true });
}

export function getUsersCollection(): Collection<UserDocument> {
  if (!database) {
    throw new Error('MongoDB is not connected');
  }

  return database.collection<UserDocument>(USERS_COLLECTION);
}

export async function disconnectMongo(): Promise<void> {
  await client?.close();
  client = null;
  database = null;
}
