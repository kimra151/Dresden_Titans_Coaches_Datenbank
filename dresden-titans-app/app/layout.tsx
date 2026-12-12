// app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs'
import { Inter, Sora } from 'next/font/google';
import AppShell from '../components/AppShell'; // Import der neuen Shell
import "./globals.css";

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const sora = Sora({ subsets: ['latin'], variable: '--font-sora' });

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
    <ClerkProvider>
      <html lang="de" className={`${inter.variable} ${sora.variable}`}>
        <body className="font-sans antialiased bg-ice text-navy min-h-screen">
          <AppShell>
            {children}
          </AppShell>
        </body>
      </html>
    </ClerkProvider>
  );
}