// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { deDE } from '@clerk/localizations';
import { Inter, Montserrat } from 'next/font/google';
import { unstable_rethrow } from 'next/navigation';
import { getCurrentUser } from '@/features/auth/auth';
import { getSystemSettings } from '@/features/admin/system-settings';
import { MAX_VIDEO_MB } from '@/features/drills/validation';
import { parseRole } from '@/features/auth/roles';
import AppShell from '../features/shell/components/AppShell'; // Import der neuen Shell
import "./globals.css";

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat' });

export const metadata: Metadata = {
  title: 'Coaches Vault | Dresden Titans',
  description: 'Interne Video Datenbank & Trainingsplaner',
  // Manifest (app/manifest.ts) und favicon.ico verlinkt Next selbst
  icons: { apple: '/icon-apple-180.png' },
  appleWebApp: { title: 'Coaches Vault', statusBarStyle: 'default' },
};

// Ohne maximumScale und userScalable: Zoomen bleibt erlaubt
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: '#ffffff', // wie die Kopfzeile
};

const SIGNED_OUT = { isLockedOut: false, isMaintenanceForAdmin: false, announcement: null, maxVideoMB: MAX_VIDEO_MB, inactiveCategories: [] };

/** Einstellungen für die Shell, nur für Angemeldete. Ohne Datenbank bleibt der Login erreichbar. */
async function loadShellData() {
  try {
    // Nacheinander: auth() macht die Seite dynamisch, so fragt `next build` die Datenbank nicht
    const user = await getCurrentUser();
    if (!user) return SIGNED_OUT;
    const settings = await getSystemSettings();
    const isAdmin = parseRole(user.role) === 'ADMIN';
    return {
      isLockedOut: !isAdmin && settings.maintenanceMode,
      isMaintenanceForAdmin: isAdmin && settings.maintenanceMode,
      announcement: settings.announcementActive ? settings.announcementText : null,
      maxVideoMB: settings.maxUploadSizeMB,
      inactiveCategories: settings.inactiveCategories,
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error('[layout] Einstellungen nicht ladbar:', error);
    return SIGNED_OUT;
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shell = await loadShellData();
  return (
    <html lang="de" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="font-sans antialiased bg-ice text-navy min-h-screen">
        <ClerkProvider
          localization={deDE}
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          afterSignOutUrl="/sign-in"
          // Layer, damit Tailwind-Klassen die Clerk-Styles überschreiben (siehe globals.css)
          appearance={{ cssLayerName: 'clerk' }}
        >
          <AppShell {...shell}>
            {children}
          </AppShell>
        </ClerkProvider>
      </body>
    </html>
  );
}