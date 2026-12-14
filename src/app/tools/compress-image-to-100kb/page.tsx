import React from 'react';
import ImageResizerStudio from '@/components/ImageResizerStudio';

export default function CompressImageTo100KbPage() {
  return (
    <ImageResizerStudio
      slug="compress-image-to-100kb"
      toolName="Compress Image to 100KB"
      badgeText="100KB Web & KYC Preset • Batch + ZIP • Zero Uploads"
      heading="Compress Image to 100KB"
      subtitle="Optimize JPG, PNG, and WebP photos cleanly under 100KB for fast web pages, KYC documents, and portal uploads without server uploads."
      initialMode="target_kb"
      initialTargetKb={100}
    />
  );
}
