import { NextRequest, NextResponse } from 'next/server';

function extractYouTubeId(url: string): string {
  const patterns = [
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/i,
    /[?&]v=([A-Za-z0-9_-]{11})/i,
    /youtu\.be\/([A-Za-z0-9_-]{11})/i,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/i,
    /youtube\.com\/live\/([A-Za-z0-9_-]{11})/i,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m?.[1]) return m[1];
  }
  return '';
}

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const cleanUrl = url.trim();

    // 1. YouTube Shorts / Standard Videos
    if (cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be')) {
      const videoId = extractYouTubeId(cleanUrl);
      if (!videoId) {
        return NextResponse.json(
          { error: 'Could not find a valid 11-character YouTube video or Shorts ID in this URL.' },
          { status: 400 }
        );
      }

      const canonicalWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const isShorts = cleanUrl.includes('/shorts/');
      let ytData: { title?: string; author_name?: string; author_url?: string; thumbnail_url?: string } | null = null;

      try {
        const oembedRes = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalWatchUrl)}&format=json`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (oembedRes.ok) {
          ytData = await oembedRes.json();
        }
      } catch (_) {}

      return NextResponse.json({
        success: true,
        platform: isShorts ? 'YouTube Shorts' : 'YouTube Video',
        shortcode: videoId,
        title: ytData?.title || `YouTube ${isShorts ? 'Shorts' : 'Video'} (${videoId})`,
        author: ytData?.author_name || 'YouTube Creator',
        authorUrl: ytData?.author_url || canonicalWatchUrl,
        thumbnail: ytData?.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        thumbnails: [
          {
            id: 'yt-maxres',
            label: 'HD Cover Thumbnail (1280×720)',
            url: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
            badge: '1280×720 JPG',
          },
          {
            id: 'yt-sd',
            label: 'Standard Cover (640×480)',
            url: `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
            badge: '640×480 JPG',
          },
          {
            id: 'yt-hq',
            label: 'HQ Cover (480×360)',
            url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            badge: '480×360 JPG',
          },
        ],
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        mediaType: 'video',
        videoRestricted: true,
        restrictionTitle: 'YouTube Stream Protection Notice',
        restrictionReason:
          'YouTube protects raw MP4/M4A playback streams with expiring, IP-bound signatures and ToS rules. You can watch the embedded player directly here and download all official HD thumbnail resolutions.',
      });
    }

    // 2. Twitter / X Public Posts & Videos (via FxTwitter public metadata API)
    if (cleanUrl.includes('x.com') || cleanUrl.includes('twitter.com')) {
      const match = cleanUrl.match(/status\/(\d+)/i);
      const statusId = match?.[1] || '';
      if (!statusId) {
        return NextResponse.json(
          { error: 'Please paste a full X/Twitter status URL containing /status/ID.' },
          { status: 400 }
        );
      }

      try {
        const fxRes = await fetch(`https://api.fxtwitter.com/status/${statusId}`, {
          signal: AbortSignal.timeout(6000),
          headers: { 'User-Agent': 'LocalKit.online/1.0' },
        });
        if (fxRes.ok) {
          const fx = await fxRes.json();
          const tweet = fx?.tweet;
          const videos = Array.isArray(tweet?.media?.videos) ? tweet.media.videos : [];
          const photos = Array.isArray(tweet?.media?.photos) ? tweet.media.photos : [];

          const directVideos = videos
            .filter((v: { url?: string }) => Boolean(v?.url))
            .map((v: { url: string; width?: number; height?: number }, idx: number) => ({
              id: `x-mp4-${idx}`,
              label: `X / Twitter MP4 Video${v.width && v.height ? ` (${v.width}×${v.height})` : ''}`,
              url: v.url,
              badge: 'Direct MP4',
            }));

          const thumbnails = photos
            .filter((p: { url?: string }) => Boolean(p?.url))
            .map((p: { url: string }, idx: number) => ({
              id: `x-img-${idx}`,
              label: `Post Image #${idx + 1} (JPG)`,
              url: p.url,
              badge: 'HD Image',
            }));

          const thumb = videos[0]?.thumbnail_url || photos[0]?.url || null;
          if (thumb && thumbnails.length === 0) {
            thumbnails.push({
              id: 'x-thumb',
              label: 'Video Cover Thumbnail (JPG)',
              url: thumb,
              badge: 'HD Cover',
            });
          }

          return NextResponse.json({
            success: true,
            platform: 'Twitter / X',
            shortcode: statusId,
            title: tweet?.text || `X Post (${statusId})`,
            author: tweet?.author?.screen_name ? `@${tweet.author.screen_name}` : '@x_creator',
            authorUrl: tweet?.author?.url || cleanUrl,
            thumbnail: thumb,
            thumbnails,
            directVideos,
            mediaType: directVideos.length > 0 ? 'video' : 'image',
            videoRestricted: directVideos.length === 0,
            restrictionTitle: directVideos.length === 0 ? 'No Public Video Stream Found' : undefined,
            restrictionReason:
              directVideos.length === 0
                ? 'This X post does not contain a public MP4 stream (or the account is protected).'
                : undefined,
          });
        }
      } catch (_) {}

      return NextResponse.json({
        success: true,
        platform: 'Twitter / X',
        shortcode: statusId,
        title: `X Post (${statusId})`,
        author: '@x_creator',
        authorUrl: cleanUrl,
        thumbnail: null,
        videoRestricted: true,
        restrictionTitle: 'X / Twitter Lookup Unavailable',
        restrictionReason: 'Could not reach public X metadata right now or the post is private/age-gated.',
      });
    }

    // 3. Instagram Reel / Post
    if (cleanUrl.includes('instagram.com')) {
      const match = cleanUrl.match(/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i);
      const shortcode = match ? match[1] : '';
      let oembedData: { title?: string; author_name?: string; author_url?: string; thumbnail_url?: string } | null = null;

      try {
        const oembedRes = await fetch(
          `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(cleanUrl)}`,
          {
            signal: AbortSignal.timeout(5000),
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            },
          }
        );
        if (oembedRes.ok) {
          oembedData = await oembedRes.json();
        }
      } catch (_) {}

      return NextResponse.json({
        success: true,
        platform: 'Instagram Reel',
        shortcode,
        title: oembedData?.title || `Instagram Reel (${shortcode || 'Post'})`,
        author: oembedData?.author_name ? `@${oembedData.author_name}` : '@instagram_creator',
        authorUrl: oembedData?.author_url || cleanUrl,
        thumbnail: oembedData?.thumbnail_url || null,
        thumbnails: oembedData?.thumbnail_url
          ? [{ id: 'ig-cover', label: 'Original Cover Thumbnail (JPG)', url: oembedData.thumbnail_url, badge: 'HD Cover' }]
          : [],
        embedUrl: shortcode ? `https://www.instagram.com/reel/${shortcode}/embed/` : '',
        mediaType: 'video',
        videoRestricted: true,
        restrictionTitle: 'Instagram / Meta Stream Security Notice',
        restrictionReason:
          'Meta encrypts raw .mp4 video CDN files with signed session tokens returning 403 Forbidden on automated extraction. You can preview the embed or download the HD cover thumbnail when public.',
      });
    }

    // 4. TikTok
    if (cleanUrl.includes('tiktok.com')) {
      try {
        const ttRes = await fetch(
          `https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (ttRes.ok) {
          const ttData = await ttRes.json();
          return NextResponse.json({
            success: true,
            platform: 'TikTok',
            title: ttData.title || 'TikTok Video',
            author: ttData.author_name ? `@${ttData.author_name}` : '@tiktok_creator',
            authorUrl: ttData.author_url || cleanUrl,
            thumbnail: ttData.thumbnail_url || null,
            thumbnails: ttData.thumbnail_url
              ? [{ id: 'tt-cover', label: 'Original Video Cover (JPG)', url: ttData.thumbnail_url, badge: 'HD Cover' }]
              : [],
            mediaType: 'video',
            videoRestricted: true,
            restrictionTitle: 'TikTok Stream Security Notice',
            restrictionReason:
              'TikTok restricts unauthenticated direct .mp4 streams outside signed mobile sessions. Official cover thumbnail and creator info are shown above.',
          });
        }
      } catch (_) {}
    }

    return NextResponse.json({
      success: true,
      platform: 'Social Media',
      title: 'Unsupported or Protected Link',
      author: '@creator',
      authorUrl: cleanUrl,
      thumbnail: null,
      videoRestricted: true,
      restrictionTitle: 'Platform Stream Unavailable',
      restrictionReason:
        'Please paste a valid public link from YouTube Shorts/Videos, X (Twitter), Instagram Reels, or TikTok.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to extract media';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
