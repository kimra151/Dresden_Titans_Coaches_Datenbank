// app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs';
import { deDE } from '@clerk/localizations';
import { Inter, Montserrat } from 'next/font/google';
import AppShell from '../components/AppShell'; // Import der neuen Shell
import "./globals.css";

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat' });

export const metadata = {
  title: 'Coaches Vault | Dresden Titans',
  description: 'Interne Video Datenbank & Trainingsplaner',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
          <AppShell>
            {children}
          </AppShell>
        </ClerkProvider>
      </body>
    </html>
  );
}