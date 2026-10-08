import { lazy, Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { RemoteLoadError } from './RemoteLoadError';

const WatchLogApp = lazy(() =>
  import('watchlog/WatchLogApp').catch((error: Error) => ({
    default: function WatchLogRemoteLoadError() {
      return (
        <p role="alert">
          Could not load the WatchLog remote. Run{' '}
          <code>npm run dev:remote</code> (port 3001), then refresh this page.
          {error.message ? ` (${error.message})` : null}
        </p>
      );
    },
  })),
);

export default function HostApp() {
  return (
    <BrowserRouter>
      <header
        style={{
          padding: '8px 16px',
          background: '#111827',
          color: '#f9fafb',
          fontFamily: 'system-ui, sans-serif',
          fontSize: 14,
        }}
      >
        Host shell · WatchLog is loaded from http://localhost:3001/remoteEntry.js
      </header>
      <RemoteLoadError>
        <Suspense fallback={<p>Loading WatchLog…</p>}>
          <WatchLogApp />
        </Suspense>
      </RemoteLoadError>
    </BrowserRouter>
  );
}
