import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_MEDIA_HOSTS = [
  'i.ytimg.com',
  'img.youtube.com',
  'yt3.ggpht.com',
  'pbs.twimg.com',
  'video.twimg.com',
  'abs.twimg.com',
  'cdninstagram.com',
  'fbcdn.net',
  'tiktokcdn.com',
  'tiktokcdn-us.com',
];

function isAllowedMediaHost(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_MEDIA_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const targetUrl = searchParams.get('url')?.trim() || '';
    const downloadName = searchParams.get('download')?.trim() || '';

    if (!targetUrl || !isAllowedMediaHost(targetUrl)) {
      return new NextResponse('Invalid or unsupported media host', { status: 400 });
    }

    const headers: Record<string, string> = {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/apng,image/*,video/mp4,*/*;q=0.8',
    };

    if (targetUrl.includes('instagram') || targetUrl.includes('fbcdn')) {
      headers.Referer = 'https://www.instagram.com/';
    } else if (targetUrl.includes('twimg.com')) {
      headers.Referer = 'https://x.com/';
    }

    const res = await fetch(targetUrl, { headers });
    if (!res.ok) {
      return new NextResponse(`Upstream returned ${res.status}`, { status: res.status });
    }

    const contentType = res.headers.get('content-type') || 'application/octet-stream';
    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Content-Disposition': downloadName
          ? `attachment; filename="${downloadName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
          : 'inline',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal proxy error';
    return new NextResponse(message, { status: 500 });
  }
}
