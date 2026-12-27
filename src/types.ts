export type ViewId = 'home' | 'groceries' | 'dev' | 'life' | 'eod';

export type OpenLoopStatus = 'active' | 'paused' | 'blocked' | 'done';

export type OpenLoopCategory = 'dev-task' | 'side-project' | 'course' | 'book';

export interface GroceryWindow {
  id: string;
  label: string;
  days: number;
  startsAt: string; // ISO date string
  endsAt: string;   // ISO date string
}

export interface GroceryItem {
  id: string;
  windowId: string;
  name: string;
  quantity?: string;
  bought: boolean;
  createdAt: string;
}

export interface OpenLoopItem {
  id: string;
  view: 'dev' | 'life';
  category: OpenLoopCategory;
  title: string;
  status: OpenLoopStatus;
  pauseNote: string;
  deadline?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  version: 1;
  groceryWindows: GroceryWindow[];
  groceryItems: GroceryItem[];
  openLoops: OpenLoopItem[];
  eodDismissedDate?: string; // YYYY-MM-DD
  eodHour?: number; // 0..23, defaults to 18 (6 PM)
  theme?: 'light' | 'dark';
}
