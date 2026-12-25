import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const openLibrarySearchUrl =
  'https://openlibrary.org/search.json';

const demoUser = {
  id: 1,
  firstName: 'Arjun',
  lastName: 'Sharma',
  email: 'arjunsharma@demo.com',
};

export const server = setupServer(
  http.get('/api/auth/me', () =>
    HttpResponse.json({ error: 'Not authenticated' }, { status: 401 }),
  ),
  http.post('/api/auth/register', async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      firstName?: string;
      lastName?: string;
    };
    if (body.email === 'arjunsharma@demo.com') {
      return HttpResponse.json(
        { error: 'Email already registered' },
        { status: 409 },
      );
    }
    return HttpResponse.json(
      {
        user: {
          id: 99,
          firstName: body.firstName ?? 'New',
          lastName: body.lastName ?? 'User',
          email: body.email ?? 'new@test.com',
        },
      },
      { status: 201 },
    );
  }),
  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    if (
      body.email === 'arjunsharma@demo.com' &&
      body.password === '123'
    ) {
      return HttpResponse.json({ user: demoUser });
    }
    return HttpResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }),
  http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
  http.get(openLibrarySearchUrl, () =>
    HttpResponse.json({ docs: [] }),
  ),
  http.get('https://openlibrary.org/trending/now.json', () =>
    HttpResponse.json({ works: [] }),
  ),
  http.get('https://api.themoviedb.org/3/movie/popular', () =>
    HttpResponse.json({ results: [] }),
  ),
  http.get('https://api.themoviedb.org/3/search/movie', () =>
    HttpResponse.json({ results: [] }),
  ),
);
