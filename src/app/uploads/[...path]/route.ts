import { NextRequest, NextResponse } from 'next/server';
import { BACKEND } from '@/utils/backend';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const target = `${BACKEND}/uploads/${path.join('/')}`;

  const headers = new Headers();
  const range = req.headers.get('range');
  if (range) headers.set('range', range);

  try {
    const upstream = await fetch(target, { headers, cache: 'no-store' });
    const out = new Headers();
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
      const v = upstream.headers.get(h);
      if (v) out.set(h, v);
    }
    out.set('cache-control', 'public, max-age=3600');
    return new NextResponse(upstream.body, { status: upstream.status, headers: out });
  } catch (error: any) {
    console.error('Uploads proxy failed:', target, error?.cause?.code || error?.message);
    return new NextResponse('Upload unreachable', { status: 502 });
  }
}