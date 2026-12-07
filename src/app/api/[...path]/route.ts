import { NextRequest, NextResponse } from 'next/server';
import { BACKEND } from '@/utils/backend';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ path: string[] }> };

async function proxy(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const target = `${BACKEND}/api/${path.join('/')}${req.nextUrl.search}`;

  const headers = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const token = req.cookies.get('token')?.value;
  if (token) headers.set('authorization', `Bearer ${token}`);

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      redirect: 'manual',
      cache: 'no-store',
    });

    const out = new Headers();
    for (const h of ['content-type', 'content-disposition']) {
      const v = upstream.headers.get(h);
      if (v) out.set(h, v);
    }
    out.set('cache-control', 'no-store');

    return new NextResponse(upstream.body, { status: upstream.status, headers: out });
  } catch (error: any) {
    console.error('API proxy failed:', req.method, target, error?.cause?.code || error?.message);
    return NextResponse.json(
      { message: `Backend unreachable: ${error?.cause?.code || error?.message} [${target}]` },
      { status: 502 },
    );
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };