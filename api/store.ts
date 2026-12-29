export const config = {
  runtime: 'edge',
};

const PREFIX = 'champa_infantiles_v1_';

export default async function handler(req: Request): Promise<Response> {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    return new Response(JSON.stringify({ error: 'Database not configured' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  const reqUrl = new URL(req.url);

  if (req.method === 'GET') {
    const key = reqUrl.searchParams.get('key');
    if (!key) {
      return new Response(JSON.stringify({ error: 'Missing key' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      });
    }

    const res = await fetch(`${url}/get/${encodeURIComponent(PREFIX + key)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    let parsed = null;
    if (data?.result) {
      try {
        parsed = JSON.parse(data.result);
        if (typeof parsed === 'string') {
          parsed = JSON.parse(parsed);
        }
      } catch {
        parsed = data.result;
      }
    }
    return new Response(JSON.stringify({ value: parsed }), {
      status: 200,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store, max-age=0',
      },
    });
  }

  if (req.method === 'POST') {
    const body = (await req.json()) as {
      key?: string;
      value?: unknown;
      action?: 'merge_rsvp' | 'merge_social_rsvp';
      targetId?: string;
      itemId?: string;
      item?: unknown;
    };

    if (body?.action === 'merge_rsvp' && body.targetId && body.itemId) {
      const getRes = await fetch(`${url}/get/${encodeURIComponent(PREFIX + 'convocatorias')}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const getData = await getRes.json();
      let list: Array<{ id: string; responses: Record<string, unknown>; updatedAt?: string }> = [];
      if (getData?.result) {
        let parsed = JSON.parse(getData.result);
        if (typeof parsed === 'string') parsed = JSON.parse(parsed);
        if (Array.isArray(parsed)) list = parsed;
      }
      const next = list.map((c) =>
        c.id === body.targetId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              responses: { ...(c.responses ?? {}), [body.itemId!]: body.item },
            }
          : c
      );
      await fetch(`${url}/set/${encodeURIComponent(PREFIX + 'convocatorias')}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(next),
      });
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    if (body?.action === 'merge_social_rsvp' && body.targetId && body.itemId) {
      const getRes = await fetch(`${url}/get/${encodeURIComponent(PREFIX + 'socialEvents')}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const getData = await getRes.json();
      let list: Array<{ id: string; rsvps?: Record<string, unknown> }> = [];
      if (getData?.result) {
        let parsed = JSON.parse(getData.result);
        if (typeof parsed === 'string') parsed = JSON.parse(parsed);
        if (Array.isArray(parsed)) list = parsed;
      }
      const next = list.map((ev) =>
        ev.id === body.targetId
          ? { ...ev, rsvps: { ...(ev.rsvps ?? {}), [body.itemId!]: body.item } }
          : ev
      );
      await fetch(`${url}/set/${encodeURIComponent(PREFIX + 'socialEvents')}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(next),
      });
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    if (!body?.key) {
      return new Response(JSON.stringify({ error: 'Missing key' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      });
    }

    await fetch(`${url}/set/${encodeURIComponent(PREFIX + body.key)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body.value),
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: { 'content-type': 'application/json' },
  });
}
