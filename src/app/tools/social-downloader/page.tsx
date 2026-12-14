'use client';

import React, { useState } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import {
  Share2,
  Download,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Film,
  RefreshCw,
  Zap,
  Image as ImageIcon,
  ShieldAlert,
  Play,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';

interface FormatOption {
  id: string;
  quality: string;
  size: string;
  type: 'video' | 'image';
  ext: string;
  badge: string;
  url?: string;
  disabled?: boolean;
}

interface ExtractedMediaState {
  title: string;
  author: string;
  authorUrl: string;
  platform: string;
  shortcode: string;
  sourceUrl: string;
  thumbnail: string | null;
  embedUrl: string | null;
  videoRestricted: boolean;
  restrictionTitle: string | null;
  restrictionReason: string | null;
  formats: FormatOption[];
}

export default function SocialDownloaderPage() {
  const [urlInput, setUrlInput] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractedMedia, setExtractedMedia] = useState<ExtractedMediaState | null>(null);
  const [showEmbedPlayer, setShowEmbedPlayer] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const [activeDownloadFormat, setActiveDownloadFormat] = useState<string | null>(null);
  const [downloadSuccessFormat, setDownloadSuccessFormat] = useState<string | null>(null);

  const demoUrls = [
    { label: 'YouTube Shorts', url: 'https://youtube.com/shorts/La8j6NokPps?si=gqeV-cTfYnMjfHM4' },
    { label: 'Instagram Reel', url: 'https://www.instagram.com/reel/DgMUBJrvmB4/' },
    { label: 'Twitter / X', url: 'https://x.com/NASA/status/1800000000000000000' },
    { label: 'TikTok Video', url: 'https://www.tiktok.com/@scout2015/video/6718335390845095173' },
  ];

  const detectPlatform = (url: string) => {
    if (url.includes('instagram.com')) return { name: 'Instagram Reel', badge: 'bg-gradient-to-r from-purple-500 to-rose-500' };
    if (url.includes('tiktok.com')) return { name: 'TikTok', badge: 'bg-black' };
    if (url.includes('youtube.com') || url.includes('youtu.be')) return { name: 'YouTube', badge: 'bg-red-600' };
    if (url.includes('twitter.com') || url.includes('x.com')) return { name: 'Twitter / X', badge: 'bg-slate-900' };
    return null;
  };

  const platform = detectPlatform(urlInput);

  const handleFetchMedia = async () => {
    if (!urlInput || !urlInput.startsWith('http')) {
      setError('Please paste a valid public social media link (YouTube Shorts, X, Instagram, or TikTok).');
      return;
    }

    setError('');
    setIsExtracting(true);
    setExtractedMedia(null);
    setShowEmbedPlayer(false);
    setDownloadSuccessFormat(null);

    try {
      const res = await fetch('/api/social-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to inspect media link.');
      }

      const formats: FormatOption[] = [];

      if (Array.isArray(data.directVideos)) {
        data.directVideos.forEach((v: { id: string; label: string; url: string; badge: string }) => {
          formats.push({
            id: v.id,
            quality: v.label,
            size: 'MP4 Video',
            type: 'video',
            ext: 'mp4',
            badge: v.badge || 'Direct MP4',
            url: `/api/image-proxy?url=${encodeURIComponent(v.url)}&download=${encodeURIComponent(`LocalKit_${data.shortcode || 'video'}.mp4`)}`,
          });
        });
      }

      if (Array.isArray(data.thumbnails) && data.thumbnails.length > 0) {
        data.thumbnails.forEach((t: { id: string; label: string; url: string; badge: string }) => {
          formats.push({
            id: t.id,
            quality: t.label,
            size: 'Original Image',
            type: 'image',
            ext: 'jpg',
            badge: t.badge || 'HD Image',
            url: `/api/image-proxy?url=${encodeURIComponent(t.url)}`,
          });
        });
      } else if (data.thumbnail) {
        formats.push({
          id: 'thumb',
          quality: 'Original HD Cover Thumbnail (JPG)',
          size: 'Original Image',
          type: 'image',
          ext: 'jpg',
          badge: 'HD Cover',
          url: `/api/image-proxy?url=${encodeURIComponent(data.thumbnail)}`,
        });
      }

      if (data.videoRestricted) {
        formats.push({
          id: 'video-restricted',
          quality: `${data.platform || 'Platform'} Direct Raw MP4 Stream`,
          size: 'Protected by Platform',
          type: 'video',
          ext: 'mp4',
          badge: 'Restricted',
          disabled: true,
        });
      }

      setExtractedMedia({
        title: data.title || 'Social Media Post',
        author: data.author || '@creator',
        authorUrl: data.authorUrl || urlInput,
        platform: data.platform || (platform ? platform.name : 'Social Media'),
        shortcode: data.shortcode || '',
        sourceUrl: urlInput,
        thumbnail: data.thumbnail || null,
        embedUrl: data.embedUrl || null,
        videoRestricted: Boolean(data.videoRestricted),
        restrictionTitle: data.restrictionTitle || null,
        restrictionReason: data.restrictionReason || null,
        formats,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to inspect this URL right now.');
    } finally {
      setIsExtracting(false);
    }
  };

  const triggerDownload = async (fmt: FormatOption) => {
    if (fmt.disabled || !fmt.url) return;
    setActiveDownloadFormat(fmt.id);
    setDownloadSuccessFormat(null);

    try {
      const res = await fetch(fmt.url);
      if (!res.ok) throw new Error('Asset unavailable at this resolution.');
      const blob = await res.blob();
      const filename = `LocalKit_${extractedMedia?.shortcode || 'social'}_${fmt.id}.${fmt.ext}`;
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(u), 3000);
      setDownloadSuccessFormat(fmt.id);
    } catch (_) {
      setError('Could not fetch this resolution (for example 1280×720 maxres may not exist on older Shorts—try 640×480 or 480×360).');
    } finally {
      setActiveDownloadFormat(null);
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Social Media Video & Post Downloader" slug="social-downloader" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3 shadow-2xs">
          <Share2 className="w-3.5 h-3.5 text-rose-600" />
          <span>YouTube Shorts • X/Twitter MP4 • Cover Extractor</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Social Media Post &amp; Cover Downloader
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Inspect public links from YouTube Shorts, X / Twitter (direct MP4 when public), Instagram Reels, and TikTok to preview embeds and download HD cover thumbnails.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-400 font-semibold mr-1">Quick Test:</span>
          {demoUrls.map((demo) => (
            <button
              key={demo.label}
              type="button"
              onClick={() => {
                setUrlInput(demo.url);
                setError('');
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              + {demo.label}
            </button>
          ))}
        </div>
      </div>

      {/* URL Input Box */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm mb-8">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setError('');
              }}
              placeholder="Paste YouTube Shorts, X/Twitter, Instagram, or TikTok link..."
              className="w-full px-4 py-3.5 rounded-2xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-28"
            />
            {platform && (
              <span className={`absolute right-3 top-3 px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg text-white shadow-2xs ${platform.badge}`}>
                {platform.name}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleFetchMedia}
            disabled={isExtracting}
            className="px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isExtracting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Inspecting...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Inspect Link</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="text-xs text-rose-600 mt-3 flex items-center gap-1.5 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4 mt-6 pt-6 border-t border-slate-100 text-xs font-semibold text-slate-500">
          <span className="text-slate-400">Supported:</span>
          <span className="text-slate-700">YouTube &amp; Shorts (Embed + HD Covers)</span>
          <span className="text-slate-700">Twitter / X (Public MP4 + Photos)</span>
          <span className="text-slate-700">Instagram &amp; TikTok (Cover Info)</span>
        </div>
      </div>

      <AdBanner slot="in-tool" />

      {extractedMedia && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 animate-fadeIn mt-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {/* Cover / Embed Preview */}
            <div className="w-full sm:w-64 shrink-0 space-y-2.5">
              {showEmbedPlayer && extractedMedia.embedUrl ? (
                <div className="aspect-[9/16] rounded-2xl overflow-hidden bg-slate-950 shadow-lg border border-slate-200">
                  <iframe
                    src={extractedMedia.embedUrl}
                    title={extractedMedia.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : extractedMedia.thumbnail ? (
                <div className="relative aspect-[9/14] rounded-2xl overflow-hidden bg-slate-900 shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={extractedMedia.thumbnail}
                    alt="Media thumbnail"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.dataset.proxied) {
                        el.dataset.proxied = '1';
                        el.src = `/api/image-proxy?url=${encodeURIComponent(extractedMedia.thumbnail!)}`;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[10px] font-semibold">
                    {extractedMedia.platform}
                  </span>
                </div>
              ) : (
                <div className="aspect-[9/14] rounded-2xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-4 text-center">
                  <Film className="w-8 h-8 text-slate-400 mb-2" />
                  <p className="text-xs font-bold text-slate-600">{extractedMedia.platform}</p>
                </div>
              )}

              {extractedMedia.embedUrl && (
                <button
                  type="button"
                  onClick={() => setShowEmbedPlayer((v) => !v)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{showEmbedPlayer ? 'Show Cover Image' : 'Watch Embedded Player'}</span>
                </button>
              )}
            </div>

            <div className="flex-1 space-y-4 w-full">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                    {extractedMedia.platform}
                  </span>
                  <a
                    href={extractedMedia.authorUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <span>{extractedMedia.author}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900 mt-2 line-clamp-3">
                  {extractedMedia.title}
                </h3>
              </div>

              {extractedMedia.videoRestricted && extractedMedia.restrictionReason && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-bold text-amber-800">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{extractedMedia.restrictionTitle || 'Platform Stream Notice'}</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    {extractedMedia.restrictionReason}
                  </p>
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Available Media Assets ({extractedMedia.formats.filter((f) => !f.disabled).length})
                </span>

                <div className="grid grid-cols-1 gap-2.5">
                  {extractedMedia.formats.map((fmt) => {
                    const isDownloading = activeDownloadFormat === fmt.id;
                    const isSuccess = downloadSuccessFormat === fmt.id;

                    return (
                      <div
                        key={fmt.id}
                        className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                          fmt.disabled
                            ? 'bg-slate-50 border-slate-200 opacity-60'
                            : 'bg-white hover:border-indigo-300 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl ${fmt.disabled ? 'bg-slate-200 text-slate-400' : 'bg-indigo-50 text-indigo-600'}`}>
                            {fmt.type === 'image' ? <ImageIcon className="w-4 h-4" /> : <Film className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-xs text-slate-800">{fmt.quality}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {fmt.badge}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5">{fmt.size}</span>
                          </div>
                        </div>

                        {!fmt.disabled && (
                          <button
                            type="button"
                            onClick={() => triggerDownload(fmt)}
                            disabled={isDownloading}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold"
                          >
                            {isDownloading ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Saving...</span>
                              </>
                            ) : isSuccess ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Saved</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span>Download .{fmt.ext}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
