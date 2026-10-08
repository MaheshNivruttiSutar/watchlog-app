const path = require('node:path');
const dotenv = require('dotenv');

const projectRoot = path.resolve(__dirname, '..');
const DEFAULT_API_PORT = 3002;

function readApiPort() {
  const serverEnvPath = path.join(projectRoot, 'server', '.env');
  const parsed = dotenv.config({ path: serverEnvPath }).parsed ?? {};
  const raw = parsed.PORT ?? process.env.PORT;
  if (!raw) {
    return DEFAULT_API_PORT;
  }

  const port = Number(raw);
  if (!Number.isInteger(port) || port <= 0) {
    return DEFAULT_API_PORT;
  }

  return port;
}

/** Webpack devServer proxy: browser `/api` → Express API (webpack-dev-server v6 array shape). */
function getDevApiProxyConfig() {
  const port = readApiPort();
  return [
    {
      context: ['/api'],
      target: `http://localhost:${port}`,
      changeOrigin: true,
    },
  ];
}

module.exports = { getDevApiProxyConfig, readApiPort };
