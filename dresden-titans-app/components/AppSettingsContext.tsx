"use client";

import { createContext, useContext } from "react";
import { MAX_VIDEO_MB } from "@/features/drills/validation";

export interface AppSettings {
  maxVideoMB: number;
  /** Schlüssel der abgeschalteten Kategorien */
  inactiveCategories: string[];
}

const AppSettingsContext = createContext<AppSettings>({ maxVideoMB: MAX_VIDEO_MB, inactiveCategories: [] });

export const AppSettingsProvider = AppSettingsContext.Provider;
export const useAppSettings = () => useContext(AppSettingsContext);
