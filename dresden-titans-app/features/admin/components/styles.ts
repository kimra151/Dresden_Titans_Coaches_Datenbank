export const FOCUS = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
/** 44 px unter lg und bei Touch, mit der Maus am Desktop bleibt es dicht */
export const TOUCH = "max-lg:min-h-11 pointer-coarse:min-h-11";
/** Eingabefeld in einem FormDialog. text-base auf dem Handy: Darunter zoomt iOS beim Antippen in die Seite. */
export const FIELD = `mt-1.5 block w-full rounded-xl border border-neutral bg-white p-3 text-base font-normal focus-visible:border-primary md:text-sm ${TOUCH} ${FOCUS}`;
export const ICON_BUTTON = `inline-flex items-center justify-center rounded-lg p-2.5 text-slate transition-colors hover:bg-ice hover:text-navy max-lg:size-11 pointer-coarse:size-11 ${FOCUS}`;
/** Label um ein Auswahlkästchen: das Kästchen ist 16 px, das Label 44 px, wo getippt wird */
export const CHECK_LABEL = "flex cursor-pointer p-3 max-lg:p-3.5 pointer-coarse:p-3.5";
