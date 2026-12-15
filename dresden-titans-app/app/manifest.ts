import type { MetadataRoute } from 'next';

// Adressen mit Endung: proxy.ts lässt sie ohne Login durch, der Browser lädt das Manifest ohne Cookies
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Coaches Vault | Dresden Titans',
    short_name: 'Coaches Vault',
    description: 'Interne Video Datenbank & Trainingsplaner',
    lang: 'de',
    start_url: '/',
    display: 'standalone',
    background_color: '#e6f4fa', // ice
    theme_color: '#ffffff', // wie in app/layout.tsx
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
