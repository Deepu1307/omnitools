import React from 'react';
import ImageResizerStudio from '@/components/ImageResizerStudio';

export default function CompressImageToKbPage() {
  return (
    <ImageResizerStudio
      slug="compress-image-to-kb"
      toolName="Compress Image to Exact KB (20KB, 50KB, 100KB)"
      badgeText="Exact Portal Size Targets • Batch + ZIP • 100% Client-Side"
      heading="Compress Image to Exact KB Size"
      subtitle="Shrink JPG, PNG, and WebP photos cleanly under 20KB, 50KB, 100KB, or any custom file weight for visa forms, exams, and job portals without server uploads."
      initialMode="target_kb"
      initialTargetKb={50}
    />
  );
}
