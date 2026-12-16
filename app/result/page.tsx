"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getScan } from "@/lib/scan-storage";
import type { ScanRecord } from "@/lib/scan-storage";

function ResultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get("id");
  const [record, setRecord] = useState<ScanRecord | null | undefined>(
    undefined
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecord(id ? getScan(id) : null);
  }, [id]);

  // Loading state
  if (record === undefined) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  // Not found
  if (record === null) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-5xl">🔍</p>
        <h2 className="text-xl font-semibold">Scan not found</h2>
        <p className="text-sm text-zinc-400 max-w-xs">
          This scan may have been cleared from storage. Try scanning again.
        </p>
        <Link
          href="/scan"
          className="mt-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          Scan Again
        </Link>
      </div>
    );
  }

  const { component, capturedImage } = record;

  return (
    <div className="max-w-lg mx-auto w-full px-4 py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <ChevronLeftIcon />
          Back
        </button>
        <Link
          href="/scan"
          className="text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          Scan Again
        </Link>
      </div>

      {/* Captured image */}
      {capturedImage && (
        <div className="rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 max-h-56 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={capturedImage}
            alt="Captured component"
            className="max-h-56 w-full object-contain"
          />
        </div>
      )}

      {/* No component found */}
      {!component ? (
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Could not identify component</h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            No electronic component was detected in this image. Here are some
            tips:
          </p>
          <ul className="space-y-1.5 text-sm text-zinc-300">
            {[
              "Make sure the component is well lit and in focus",
              "Get closer — fill the frame with the component",
              "Use a plain, contrasting background (e.g. white paper)",
              "Avoid harsh shadows or reflections",
            ].map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="text-indigo-400 shrink-0">•</span>
                {tip}
              </li>
            ))}
          </ul>
          <Link
            href="/scan"
            className="mt-2 inline-flex items-center justify-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            Try Again
          </Link>
        </div>
      ) : (
        <>
          {/* Component header */}
          <div>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <h1 className="text-2xl font-bold">{component.name}</h1>
              <ConfidenceBadge confidence={component.confidence} />
            </div>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              <CategoryChip label={component.category} />
            </div>
          </div>

          {/* Description */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4">
            <p className="text-sm text-zinc-300 leading-relaxed">
              {component.description}
            </p>
          </div>

          {/* Specifications */}
          {Object.keys(component.specs).length > 0 && (
            <Section title="Specifications">
              <div className="divide-y divide-white/5">
                {Object.entries(component.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-4 py-2.5 text-sm">
                    <span className="text-zinc-400 shrink-0">{key}</span>
                    <span className="text-zinc-100 text-right">{value}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Common uses */}
          {component.uses.length > 0 && (
            <Section title="Common Uses">
              <ol className="space-y-2">
                {component.uses.map((use, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="text-indigo-400 font-mono text-xs mt-0.5 shrink-0 w-5">
                      {i + 1}.
                    </span>
                    <span className="text-zinc-300">{use}</span>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {/* How to identify */}
          {component.identify && (
            <Section title="How to Identify">
              <p className="text-sm text-zinc-400 leading-relaxed">
                {component.identify}
              </p>
            </Section>
          )}

          {/* Notes / warnings */}
          {component.notes && (
            <div className="bg-amber-500/5 border-l-2 border-amber-500/60 rounded-r-xl p-4">
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-1">
                Important Note
              </p>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {component.notes}
              </p>
            </div>
          )}

          {/* CTA */}
          <div className="flex flex-col gap-3 pt-2">
            <Link
              href="/scan"
              className="flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-colors"
            >
              <ChevronLeftIcon />
              Scan Another Component
            </Link>
            <Link
              href="/history"
              className="flex items-center justify-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 font-medium rounded-xl transition-colors text-sm"
            >
              View Scan History
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4">
      <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3">
        {title}
      </h2>
      {children}
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = (confidence * 100).toFixed(0);
  const color =
    confidence >= 0.8
      ? "text-green-400 bg-green-400/10 border-green-400/20"
      : confidence >= 0.6
      ? "text-yellow-400 bg-yellow-400/10 border-yellow-400/20"
      : "text-red-400 bg-red-400/10 border-red-400/20";
  return (
    <span
      className={`text-sm font-mono px-2.5 py-1 rounded-lg border shrink-0 ${color}`}
    >
      {pct}% confidence
    </span>
  );
}

function CategoryChip({ label }: { label: string }) {
  return (
    <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
      {label}
    </span>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export default function ResultPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        </div>
      }
    >
      <ResultContent />
    </Suspense>
  );
}
