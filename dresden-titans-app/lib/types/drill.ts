import type { Category, Level } from "@prisma/client";

// ═══════════════════════════════════════════════════════════
// CLIENT-TYPEN
// Prisma Date-Objekte werden zu Strings serialisiert!
// ═══════════════════════════════════════════════════════════

export interface DrillAuthor {
  id: string;
  name: string;
  role: string;
  avatar: string | null;
}

export interface Drill {
  id: string;
  title: string;
  category: Category;
  level: Level;
  duration: string;
  players: string;
  objective: string;
  videoUrl: string;
  posterImage: string | null;
  execution: string[];
  keyPoints: string[];
  mistakeError: string | null;
  mistakeFix: string | null;
  constraints: string | null;
  authorId: string;
  author: DrillAuthor;
  createdAt: string; // ISO-String
  updatedAt: string; // ISO-String
}

export interface DrillListItem {
  id: string;
  title: string;
  category: Category;
  level: Level;
  duration: string;
  videoUrl: string;
  posterImage: string | null;
  
  // Wiederverwendung des bestehenden Typs für Konsistenz
  author: Pick<DrillAuthor, 'name' | 'avatar'>;
  
  createdAt: string;

  objective?: string | null;       
  execution?: string[] | null;     
  keyPoints?: string[] | null;
}

export interface PaginatedDrills {
  drills: DrillListItem[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}