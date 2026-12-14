import React from 'react';
import ImageResizerStudio from '@/components/ImageResizerStudio';

export default function CompressImageTo20KbPage() {
  return (
    <ImageResizerStudio
      slug="compress-image-to-20kb"
      toolName="Compress Image to 20KB"
      badgeText="20KB Signature & Exam Preset • Batch + ZIP • Zero Uploads"
      heading="Compress Image & Signature to 20KB"
      subtitle="Shrink signatures, passport photos, and ID scans cleanly under 20KB for exam portals, PAN forms, and visa uploads inside your browser."
      initialMode="target_kb"
      initialTargetKb={20}
    />
  );
}
