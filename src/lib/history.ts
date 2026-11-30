import type { AnalysisResult } from "../types/analysis";

export interface HistoryEntry {
  id: string;
  fileName: string;
  analyzedAt: string;
  result: AnalysisResult;
}

const STORAGE_KEY = "pdf-insight-history";
const MAX_ENTRIES = 20;

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addToHistory(result: AnalysisResult): HistoryEntry {
  const entry: HistoryEntry = {
    id: generateId(),
    fileName: result.document.fileName,
    analyzedAt: new Date().toISOString(),
    result,
  };

  const history = getHistory();
  history.unshift(entry);

  // Keep only last MAX_ENTRIES
  const trimmed = history.slice(0, MAX_ENTRIES);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // localStorage full — remove oldest entries and retry
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed.slice(0, 10)));
    } catch {
      // Give up silently
    }
  }

  return entry;
}

export function removeFromHistory(id: string): void {
  const history = getHistory().filter((entry) => entry.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
