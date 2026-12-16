"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { getAllScans, clearAllScans } from "@/lib/scan-storage";
import type { ScanRecord } from "@/lib/scan-storage";

export default function HistoryPage() {
  const [records, setRecords] = useState<ScanRecord[] | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecords(getAllScans());
  }, []);

  const handleClear = useCallback(() => {
    clearAllScans();
    setRecords([]);
  }, []);

  // Loading skeleton while localStorage is read on the client
  if (records === null) {
    return (
      <div className="px-4 py-6 max-w-lg mx-auto w-full">
        <div className="mb-6 h-8 w-40 rounded-lg bg-zinc-800 animate-pulse" />
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-center gap-3 py-3 border-b border-zinc-800"
          >
            <div className="w-16 h-12 rounded-lg bg-zinc-800 animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-24 rounded bg-zinc-800 animate-pulse" />
              <div className="h-3 w-16 rounded bg-zinc-800 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="w-14 h-14 rounded-full bg-zinc-800 flex items-center justify-center">
          <ClockIcon />
        </div>
        <div>
          <p className="font-semibold">No scans yet</p>
          <p className="text-sm text-zinc-400 mt-1">
            Scan a component and it will appear here.
          </p>
        </div>
        <Link
          href="/scan"
          className="mt-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          Start scanning
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-lg mx-auto w-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold">Scan History</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {records.length} scan{records.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={handleClear}
          className="text-sm text-red-400 hover:text-red-300 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-400/10"
        >
          Clear all
        </button>
      </div>

      <ul className="divide-y divide-zinc-800">
        {records.map((record) => (
          <HistoryItem key={record.id} record={record} />
        ))}
      </ul>
    </div>
  );
}

function HistoryItem({ record }: { record: ScanRecord }) {
  const displayName = record.component?.name ?? "Unknown Component";
  const confidence = record.component
    ? `${(record.component.confidence * 100).toFixed(0)}%`
    : null;
  const category = record.component?.category ?? null;

  return (
    <li>
      <Link
        href={`/result?id=${record.id}`}
        className="flex items-center gap-3 py-3 hover:bg-white/5 rounded-xl px-2 -mx-2 transition-colors"
      >
        {record.thumbnail ? (
          <div className="w-16 h-12 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={record.thumbnail}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-16 h-12 rounded-lg bg-zinc-800 shrink-0 flex items-center justify-center">
            <ComponentPlaceholderIcon />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{displayName}</p>
          <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2">
            <span>{formatRelativeTime(record.timestamp)}</span>
            {category && (
              <>
                <span>·</span>
                <span>{category}</span>
              </>
            )}
          </p>
        </div>

        {confidence && (
          <span className="text-xs font-mono text-zinc-400 shrink-0">
            {confidence}
          </span>
        )}
        <ChevronRightIcon />
      </Link>
    </li>
  );
}

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);

  if (diff < 60_000) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "yesterday";
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function ClockIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-zinc-500"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-zinc-600 shrink-0"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function ComponentPlaceholderIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-zinc-600"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 9h6M9 12h6M9 15h4" />
    </svg>
  );
}
