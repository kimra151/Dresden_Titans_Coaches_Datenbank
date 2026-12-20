// Sammelstelle der Drill-Actions: Aufrufer behalten den Pfad.
// Ohne "use server": Die Actions stehen in drills-read.ts und drills-write.ts.
export {
  getDrillById,
  getDrillCategoryCounts,
  getDrills,
  getMyDrills,
} from "./drills-read";
export {
  createDrill,
  deleteDrill,
  incrementDrillView,
  resubmitDrill,
  setFavorite,
} from "./drills-write";
export type { CreateDrillResult, DeleteDrillResult } from "./drills-write";
