/**
 * news.mjs — Netlify serverless function (GNews proxy)
 * ----------------------------------------------------
 * Runs on Netlify's server, NOT in the browser. It calls GNews with the API
 * key stored as an environment variable (GNEWS_API_KEY) and returns the JSON
 * to the page. Because the browser now talks to our own domain, there is no
 * CORS problem, and the key never reaches the client.
 *
 * Endpoint (via redirect in netlify.toml):  /api/news?category=..&q=..&page=..&max=..
 */
export default async (req) => {
  const { searchParams } = new URL(req.url);
  const apikey = process.env.GNEWS_API_KEY;

  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { 'content-type': 'application/json' },
    });

  if (!apikey) {
    return json({ errors: ['Server is missing GNEWS_API_KEY environment variable.'] }, 500);
  }

  const query = (searchParams.get('q') || '').trim();
  const category = searchParams.get('category') || 'general';
  const page = searchParams.get('page') || '1';
  const max = searchParams.get('max') || '9';

  const base = 'https://gnews.io/api/v4';
  const p = new URLSearchParams({ apikey, lang: 'en', max, page });
  let endpoint;
  if (query) {
    p.set('q', query);
    endpoint = `${base}/search?${p.toString()}`;
  } else {
    p.set('category', category);
    endpoint = `${base}/top-headlines?${p.toString()}`;
  }

  try {
    const upstream = await fetch(endpoint);
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        'content-type': 'application/json',
        // Cache successful responses at the edge for 5 min to save quota.
        'cache-control': upstream.ok ? 'public, max-age=300' : 'no-store',
      },
    });
  } catch (err) {
    return json({ errors: ['Upstream fetch failed: ' + err.message] }, 502);
  }
};
