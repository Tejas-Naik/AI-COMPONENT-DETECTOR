// Phase 4: localStorage scan history helpers

export type HistoryEntry = {
  id: string;
  label: string;
  confidence: number;
  thumbnail: string; // base64 JPEG
  timestamp: number;
};

export function getHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem("scan_history");
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addHistoryEntry(entry: HistoryEntry): void {
  try {
    const history = getHistory();
    history.unshift(entry);
    localStorage.setItem("scan_history", JSON.stringify(history.slice(0, 50)));
  } catch {
    // localStorage unavailable — silently skip
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem("scan_history");
  } catch {
    // ignore
  }
}
