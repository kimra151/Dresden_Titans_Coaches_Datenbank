import { verifyWebhook } from '@clerk/nextjs/webhooks';
import type { WebhookEvent } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseRole } from '@/lib/roles';

export const runtime = 'nodejs'; // Prisma läuft nicht im Edge-Runtime

const displayName = (first?: string | null, last?: string | null) =>
  [first, last].filter(Boolean).join(' ') || 'Unbekannter Trainer';

export async function POST(req: NextRequest) {
  // Konfigurationsfehler (500 → Retry) von Signaturfehlern (400 → kein Retry) trennen
  if (!process.env.CLERK_WEBHOOK_SIGNING_SECRET) {
    console.error('[clerk-webhook] CLERK_WEBHOOK_SIGNING_SECRET fehlt');
    return new Response('Server misconfigured', { status: 500 });
  }

  let evt: WebhookEvent;
  try {
    evt = await verifyWebhook(req);
  } catch (err) {
    console.error('[clerk-webhook] Signatur ungültig:', err);
    return new Response('Invalid signature', { status: 400 });
  }

  try {
    switch (evt.type) {
      case 'user.created':
      case 'user.updated': {
        const {
          id, email_addresses, primary_email_address_id,
          first_name, last_name, image_url, public_metadata,
        } = evt.data;

        // Metadata ist externer Input → casten & whitelisten, nie blind übernehmen
        const metadata = public_metadata as Record<string, unknown> | undefined;

        const email =
          email_addresses.find((e) => e.id === primary_email_address_id)
            ?.email_address ?? email_addresses[0]?.email_address ?? null;

        // upsert = idempotent → Doppelzustellungen/Retries sind harmlos
        await prisma.user.upsert({
          where: { clerkId: id },
          create: {
            clerkId: id,
            email,
            name: displayName(first_name, last_name),
            avatar: image_url,
            role: parseRole(metadata?.role),
          },
          update: {
            email,
            name: displayName(first_name, last_name),
            avatar: image_url,
            role: parseRole(metadata?.role), // Metadata = Source of Truth
          },
        });
        break;
      }

      case 'user.deleted': {
        // deleteMany statt delete: wirft nicht, falls der User schon weg ist
        const result = await prisma.user.deleteMany({
          where: { clerkId: evt.data.id },
        });
        if (result.count === 0) {
          console.warn('[clerk-webhook] user.deleted für unbekannten User');
        }
        break;
      }
      // alle anderen Events: absichtlich ignorieren → 200
    }
  } catch (err) {
    console.error(
      '[clerk-webhook] DB-Fehler:', evt.type,
      'svix-id:', req.headers.get('svix-id'), err
    );
    return new Response('DB error', { status: 500 }); // → Retry mit Backoff
  }

  return new Response('Webhook empfangen', { status: 200 });
}