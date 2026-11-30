import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const cleanUrl = url.trim();

    // 1. Instagram Reel / Post
    if (cleanUrl.includes('instagram.com')) {
      const match = cleanUrl.match(/(?:reel|p)\/([A-Za-z0-9_-]+)/i);
      const shortcode = match ? match[1] : '';

      // Query Instagram's official oEmbed API
      const oembedUrl = `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(cleanUrl)}`;
      let oembedData: any = null;

      try {
        const oembedRes = await fetch(oembedUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          },
        });
        if (oembedRes.ok) {
          oembedData = await oembedRes.json();
        }
      } catch (e) {
        console.warn('oEmbed fetch error:', e);
      }

      if (oembedData) {
        return NextResponse.json({
          success: true,
          platform: 'Instagram Reel',
          shortcode,
          title: oembedData.title || `Instagram Reel (${shortcode})`,
          author: oembedData.author_name ? `@${oembedData.author_name}` : '@instagram_creator',
          authorUrl: oembedData.author_url || `https://www.instagram.com`,
          thumbnail: oembedData.thumbnail_url || null,
          embedUrl: `https://www.instagram.com/reel/${shortcode}/embed/`,
          mediaType: 'video',
          // Note: Meta restricts unauthenticated raw .mp4 streams with 403 Forbidden
          videoRestricted: true,
          restrictionReason: 'Meta DRM & Private Session Security',
        });
      }

      return NextResponse.json({
        success: true,
        platform: 'Instagram Reel',
        shortcode,
        title: `Instagram Reel (${shortcode})`,
        author: '@instagram_creator',
        embedUrl: `https://www.instagram.com/reel/${shortcode}/embed/`,
        thumbnail: null,
        videoRestricted: true,
        restrictionReason: 'Meta restricts automated extraction without user credentials.',
      });
    }

    // 2. YouTube Shorts / Video
    if (cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be')) {
      const match = cleanUrl.match(/(?:shorts\/|watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
      const shortcode = match ? match[1] : '';

      try {
        const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(cleanUrl)}&format=json`);
        if (oembedRes.ok) {
          const ytData = await oembedRes.json();
          return NextResponse.json({
            success: true,
            platform: 'YouTube Shorts',
            shortcode,
            title: ytData.title || 'YouTube Video',
            author: ytData.author_name || 'YouTube Creator',
            authorUrl: ytData.author_url || '',
            thumbnail: ytData.thumbnail_url || (shortcode ? `https://img.youtube.com/vi/${shortcode}/hqdefault.jpg` : null),
            embedUrl: shortcode ? `https://www.youtube-nocookie.com/embed/${shortcode}?autoplay=1` : '',
            mediaType: 'video',
          });
        }
      } catch (e) {
        console.warn('YouTube oembed error:', e);
      }
    }

    // 3. TikTok
    if (cleanUrl.includes('tiktok.com')) {
      try {
        const ttRes = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`);
        if (ttRes.ok) {
          const ttData = await ttRes.json();
          return NextResponse.json({
            success: true,
            platform: 'TikTok HD',
            title: ttData.title || 'TikTok Video',
            author: ttData.author_name ? `@${ttData.author_name}` : '@tiktok_creator',
            authorUrl: ttData.author_url || '',
            thumbnail: ttData.thumbnail_url || null,
            mediaType: 'video',
          });
        }
      } catch (e) {
        console.warn('TikTok oembed error:', e);
      }
    }

    // Fallback for general URLs
    return NextResponse.json({
      success: true,
      platform: 'Social Media',
      title: 'Social Media Clip',
      author: '@creator',
      thumbnail: null,
      videoRestricted: true,
      restrictionReason: 'Platform requires user authentication to download original streams.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to extract media' }, { status: 500 });
  }
}
