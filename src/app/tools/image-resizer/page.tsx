import React from 'react';
import ImageResizerStudio from '@/components/ImageResizerStudio';

export default function ImageResizerPage() {
  return (
    <ImageResizerStudio
      slug="image-resizer"
      toolName="Image Resizer & Target-KB Batch Compressor"
      badgeText="Batch PX / CM / MM / IN • Exact KB Compression • Zero Uploads"
      heading="Image Resizer & Batch Compressor"
      subtitle="Resize one or multiple images in px, cm, mm, or inches, compress to exact KB targets (20KB, 50KB, 100KB), preview, rename, and export individually or as a ZIP."
      initialMode="quality"
      initialTargetKb={100}
    />
  );
}
