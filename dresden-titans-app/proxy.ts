import { clerkMiddleware } from '@clerk/nextjs/server';

// Interne App: alles ist geschützt, außer was hier steht.
// Neue Seiten sind damit automatisch abgesichert.
// /api/webhooks/clerk prüft selbst die Svix-Signatur.
const PUBLIC_ROUTES = /^\/(sign-in|sign-up|api\/webhooks\/clerk)(\/|$)/;

export default clerkMiddleware(
  async (auth, req) => {
    if (!PUBLIC_ROUTES.test(req.nextUrl.pathname)) await auth.protect();
  },
  { signInUrl: '/sign-in', signUpUrl: '/sign-up' },
);

export const config = {
  matcher: [
    // Alles außer Next-Interna und statischen Dateien
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
