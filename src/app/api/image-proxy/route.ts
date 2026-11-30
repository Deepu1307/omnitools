import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const rawUrl = req.url;
    const urlParamIdx = rawUrl.indexOf('?url=');
    if (urlParamIdx === -1) {
      return new NextResponse('Missing url parameter', { status: 400 });
    }

    let targetUrl = rawUrl.slice(urlParamIdx + 5);
    // Decode once if encoded
    try {
      if (targetUrl.startsWith('http%3A') || targetUrl.startsWith('https%3A')) {
        targetUrl = decodeURIComponent(targetUrl);
      }
    } catch {}

    if (!targetUrl.startsWith('http')) {
      return new NextResponse('Invalid image URL', { status: 400 });
    }

    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Referer': 'https://www.instagram.com/',
      },
    });

    if (!res.ok) {
      return new NextResponse(`Upstream returned ${res.status}`, { status: res.status });
    }

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Content-Disposition': 'inline',
      },
    });
  } catch (err: any) {
    return new NextResponse(err.message || 'Internal proxy error', { status: 500 });
  }
}
