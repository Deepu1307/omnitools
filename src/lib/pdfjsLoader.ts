'use client';

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

let loadPromise: Promise<any> | null = null;

/** Loads PDF.js 3.11.174 once in the browser and configures its web worker. */
export async function ensurePdfJs(): Promise<any> {
  if (typeof window === 'undefined') {
    throw new Error('PDF.js can only run in the browser.');
  }
  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        loadPromise = null;
        reject(new Error('PDF.js failed to initialize.'));
      }
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load PDF.js engine. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}
