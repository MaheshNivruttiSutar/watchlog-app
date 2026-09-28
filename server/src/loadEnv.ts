import { config as loadDotenv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

loadDotenv({ path: resolve(serverRoot, '.env') });
loadDotenv({ path: resolve(serverRoot, '..', '.env') });
