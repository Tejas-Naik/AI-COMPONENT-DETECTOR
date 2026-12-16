import type { ComponentData } from "@/lib/claude-vision";

export type ScanRecord = {
  id: string;
  timestamp: number;
  thumbnail: string; // small base64 data URL for history
  capturedImage: string; // larger base64 for result page display
  component: ComponentData | null;
};

const STORAGE_KEY = "scan_records";
const MAX_RECORDS = 50;

export function saveScan(record: ScanRecord): void {
  try {
    const all = getAllScans();
    all.unshift(record);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(all.slice(0, MAX_RECORDS))
    );
  } catch {
    // localStorage unavailable or quota exceeded — silently skip
  }
}

export function getScan(id: string): ScanRecord | null {
  try {
    const all = getAllScans();
    return all.find((r) => r.id === id) ?? null;
  } catch {
    return null;
  }
}

export function getAllScans(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ScanRecord[]) : [];
  } catch {
    return [];
  }
}

export function deleteScan(id: string): void {
  try {
    const all = getAllScans().filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function clearAllScans(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
