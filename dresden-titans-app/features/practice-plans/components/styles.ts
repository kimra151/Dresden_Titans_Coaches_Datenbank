export const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const BUTTON = `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold max-lg:min-h-11 pointer-coarse:min-h-11 transition-colors disabled:opacity-50 ${FOCUS_RING}`;
export const PRIMARY = `${BUTTON} bg-primary text-white hover:bg-navy`;
export const SECONDARY = `${BUTTON} border border-neutral bg-white hover:bg-ice`;
export const DANGER = `${BUTTON} border border-red-200 bg-white text-red-700 hover:bg-red-50`;
// Bis md 16px (und damit über 44px hoch), sonst zoomt iOS beim Tippen hinein
export const FIELD = `w-full rounded-xl border border-neutral bg-white px-3 py-2.5 text-base text-navy placeholder:text-slate max-lg:min-h-11 pointer-coarse:min-h-11 md:text-sm ${FOCUS_RING}`;
export const ICON_BUTTON = `flex size-11 shrink-0 items-center justify-center rounded-xl text-slate transition-colors hover:bg-ice hover:text-primary disabled:opacity-40 aria-disabled:opacity-40 ${FOCUS_RING}`;

export const OFFLINE = { success: false as const, error: "Keine Verbindung. Bitte versuche es erneut." };
