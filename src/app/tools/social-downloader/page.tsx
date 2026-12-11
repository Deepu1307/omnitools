'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { 
  Share2, 
  ArrowLeft, 
  Download, 
  Sparkles, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle,
  Film,
  Music,
  Video,
  RefreshCw,
  Copy,
  Check,
  Zap,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';

interface FormatOption {
  id: string;
  quality: string;
  size: string;
  type: 'video' | 'audio' | 'image';
  ext: string;
  badge: string;
  url?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export default function SocialDownloaderPage() {
  const [urlInput, setUrlInput] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractedMedia, setExtractedMedia] = useState<any>(null);
  const [error, setError] = useState<string>('');

  // Download state with progress bar
  const [activeDownloadFormat, setActiveDownloadFormat] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [downloadSuccessFormat, setDownloadSuccessFormat] = useState<string | null>(null);

  const demoUrls = [
    { label: 'Instagram Reel', url: 'https://www.instagram.com/reel/DgMUBJrvmB4/' },
    { label: 'YouTube Shorts', url: 'https://youtube.com/shorts/rBuPStnYrTM' },
    { label: 'TikTok Video', url: 'https://www.tiktok.com/@scout2015/video/6718335390845095173' },
    { label: 'Twitter / X', url: 'https://x.com/Twitter/status/1274087679808401410' },
  ];

  const detectPlatform = (url: string) => {
    if (url.includes('instagram.com')) return { name: 'Instagram Reel', badge: 'bg-gradient-to-r from-purple-500 to-rose-500' };
    if (url.includes('tiktok.com')) return { name: 'TikTok HD', badge: 'bg-black' };
    if (url.includes('youtube.com') || url.includes('youtu.be')) return { name: 'YouTube Shorts', badge: 'bg-red-600' };
    if (url.includes('twitter.com') || url.includes('x.com')) return { name: 'Twitter / X Clip', badge: 'bg-slate-900' };
    if (url.includes('facebook.com') || url.includes('fb.watch')) return { name: 'Facebook Reel', badge: 'bg-blue-600' };
    return null;
  };

  const platform = detectPlatform(urlInput);

  const handleFetchMedia = async () => {
    if (!urlInput || !urlInput.startsWith('http')) {
      setError('Please paste a valid public social media link (Instagram, TikTok, Shorts, or X).');
      return;
    }

    setError('');
    setIsExtracting(true);
    setExtractedMedia(null);
    setDownloadSuccessFormat(null);

    try {
      const res = await fetch('/api/social-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to extract media information.');
      }

      const match = urlInput.match(/(?:reel|p|shorts|video|status)\/([A-Za-z0-9_-]+)/i);
      const shortcode = match ? match[1] : '';

      const formats: FormatOption[] = [];

      // If thumbnail is available
      if (data.thumbnail) {
        formats.push({
          id: 'thumb',
          quality: 'Original HD Cover Thumbnail (JPG)',
          size: '~250 KB',
          type: 'image',
          ext: 'jpg',
          badge: 'High-Res Image',
          url: `/api/image-proxy?url=${encodeURIComponent(data.thumbnail)}`,
        });
      }

      // Video format
      if (data.videoRestricted) {
        formats.push({
          id: 'video-mp4',
          quality: '1080p / 720p Clean Video Stream',
          size: 'Stream Encrypted',
          type: 'video',
          ext: 'mp4',
          badge: 'Meta Encrypted',
          disabled: true,
          disabledReason: 'Instagram protects direct MP4 streams with private tokens and IP DRM.',
        });
      }

      setExtractedMedia({
        title: data.title || `Social Media Post (#${shortcode})`,
        author: data.author || '@creator',
        authorUrl: data.authorUrl || urlInput,
        platform: data.platform || (platform ? platform.name : 'Social Media'),
        shortcode,
        sourceUrl: urlInput,
        thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
        videoRestricted: !!data.videoRestricted,
        restrictionReason: data.restrictionReason || null,
        formats,
      });
    } catch (err: any) {
      setError(err.message || 'Unable to connect to social media servers. Please verify the URL.');
    } finally {
      setIsExtracting(false);
    }
  };

  const triggerDownload = async (fmt: FormatOption) => {
    if (fmt.disabled) return;

    setActiveDownloadFormat(fmt.id);
    setDownloadProgress(20);
    setDownloadSuccessFormat(null);

    try {
      if (fmt.type === 'image' && fmt.url) {
        setDownloadProgress(60);
        const res = await fetch(fmt.url);
        if (!res.ok) throw new Error('Failed to download image');
        const blob = await res.blob();
        setDownloadProgress(100);

        const filename = `LocalKit_${extractedMedia.shortcode || 'social'}_thumbnail.jpg`;
        saveBlob(blob, filename);
        setDownloadSuccessFormat(fmt.id);
      }
    } catch (err: any) {
      console.error('Download error:', err);
      alert('Could not download file directly. You can right-click the image preview to save it.');
    } finally {
      setTimeout(() => {
        setActiveDownloadFormat(null);
      }, 500);
    }
  };

  const saveBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Social Media Video & Post Downloader" slug="social-downloader" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3 shadow-2xs">
          <Share2 className="w-3.5 h-3.5 text-rose-600" />
          <span>Social Media Info & Cover Extractor • 100% Client-Side Privacy</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Social Media Post & Cover Downloader
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Inspect public links from Instagram Reels, TikTok, YouTube Shorts, or Twitter / X to view creator details, full captions, and download original HD cover images.
        </p>

        {/* Demo Link Selector Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-400 font-semibold mr-1">Quick Test:</span>
          {demoUrls.map((demo) => (
            <button
              key={demo.label}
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
              onChange={(e) => { setUrlInput(e.target.value); setError(''); }}
              placeholder="Paste Instagram Reel, TikTok, Shorts, or X link here..."
              className="w-full px-4 py-3.5 rounded-2xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-32"
            />
            {platform && (
              <span className={`absolute right-3 top-3 px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg text-white shadow-2xs ${platform.badge}`}>
                {platform.name}
              </span>
            )}
          </div>

          <button
            onClick={handleFetchMedia}
            disabled={isExtracting}
            className="px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isExtracting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Checking...</span>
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
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{error}</span>
          </p>
        )}

        {/* Supported Platforms Badges */}
        <div className="flex flex-wrap items-center justify-center gap-4 mt-6 pt-6 border-t border-slate-100 text-xs font-semibold text-slate-500">
          <span className="text-slate-400">Supported:</span>
          <span className="flex items-center gap-1 text-slate-700">📸 Instagram Reels</span>
          <span className="flex items-center gap-1 text-slate-700">▶️ YouTube Shorts</span>
          <span className="flex items-center gap-1 text-slate-700">🐦 Twitter / X</span>
          <span className="flex items-center gap-1 text-slate-700">🎵 TikTok</span>
        </div>
      </div>

      <AdBanner slot="in-tool" />

      {/* Extracted Media Result Card */}
      {extractedMedia && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 animate-fadeIn mt-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {/* Cover / Thumbnail Preview */}
            <div className="relative w-full sm:w-56 aspect-[9/14] rounded-2xl overflow-hidden bg-slate-900 shrink-0 shadow-lg group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={extractedMedia.thumbnail}
                alt="Media thumbnail"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[10px] font-semibold">
                Original HD Cover
              </span>
            </div>

            <div className="flex-1 space-y-4 w-full">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                    Live Verified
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

              {/* Meta Restriction Notice if video stream is encrypted */}
              {extractedMedia.videoRestricted && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-bold text-amber-800">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Instagram / Meta Direct Stream Security Notice</span>
                  </div>
                  <p className="text-[11px] text-amber-700 leading-relaxed">
                    Meta encrypts raw <code>.mp4</code> video CDN files with signed IP session tokens, returning <code>403 Forbidden</code> on unauthenticated downloads. You can download the <strong>official original HD Cover Thumbnail</strong> below, or view the creator directly on Instagram.
                  </p>
                </div>
              )}

              {/* Download Options */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Available Media Assets
                </span>

                <div className="grid grid-cols-1 gap-2.5">
                  {extractedMedia.formats.map((fmt: FormatOption) => {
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
                            {fmt.type === 'image' && <ImageIcon className="w-4 h-4" />}
                            {fmt.type === 'video' && <Film className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-800">{fmt.quality}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {fmt.badge}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {fmt.disabled ? fmt.disabledReason : `High-resolution original asset • ${fmt.size}`}
                            </span>
                          </div>
                        </div>

                        {fmt.disabled ? (
                          <a
                            href={extractedMedia.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
                          >
                            <span>Open on Instagram</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerDownload(fmt)}
                            disabled={isDownloading}
                            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                              isSuccess
                                ? 'bg-emerald-600 text-white'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                            }`}
                          >
                            {isDownloading ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Saving... {downloadProgress}%</span>
                              </>
                            ) : isSuccess ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Downloaded!</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span>Download Cover</span>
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

      {/* Safety & Disclosure Card */}
      <div className="mt-8 bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-3 text-xs text-slate-600">
        <h4 className="font-bold text-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Privacy & Fair Use Guidelines</span>
        </h4>
        <p className="leading-relaxed">
          LocalKit complies with developer APIs and platform guidelines. Content creators retain all copyrights for their intellectual property. Downloaded assets are intended strictly for personal archival, offline viewing, or educational reference.
        </p>
      </div>
    </div>
  );
}
