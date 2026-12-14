import React from 'react';
import ImageResizerStudio from '@/components/ImageResizerStudio';

export default function CompressImageTo50KbPage() {
  return (
    <ImageResizerStudio
      slug="compress-image-to-50kb"
      toolName="Compress Image to 50KB"
      badgeText="50KB Official Portal Preset • Batch + ZIP • Zero Uploads"
      heading="Compress Image to 50KB"
      subtitle="Reduce JPG, PNG, and WebP photos cleanly under 50KB for job applications, admissions, and government portals—100% locally."
      initialMode="target_kb"
      initialTargetKb={50}
    />
  );
}
