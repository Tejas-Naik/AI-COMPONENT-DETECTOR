import Image from "next/image";
import { getComponentByLabel } from "@/lib/componentInfo";
import type { Detection } from "@/lib/roboflow";

type Props = {
  detection: Detection;
};

export default function ResultCard({ detection }: Props) {
  const info = getComponentByLabel(detection.label);
  const confidence = (detection.confidence * 100).toFixed(0);

  if (!info) {
    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4 flex justify-between items-center gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold truncate capitalize">{detection.label}</h2>
          <p className="text-xs text-zinc-500 mt-0.5">Electronic component — no details yet</p>
        </div>
        <ConfidenceBadge value={confidence} />
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{info.name}</h2>
          <span className="text-xs text-zinc-500">{info.category}</span>
          {info.unit && (
            <span className="text-xs text-zinc-500 ml-2">· {info.unit}</span>
          )}
        </div>
        <ConfidenceBadge value={confidence} />
      </div>

      {/* Symbol + function */}
      <div className="flex items-center gap-4 px-4 pb-3">
        <div className="shrink-0 w-20 h-12 flex items-center justify-center rounded-lg bg-zinc-800 p-2">
          <Image
            src={info.symbol}
            alt={`${info.name} circuit symbol`}
            width={80}
            height={48}
            className="w-full h-full object-contain invert"
          />
        </div>
        <p className="text-sm text-zinc-300 leading-snug">{info.function}</p>
      </div>

      {/* Common uses */}
      <div className="px-4 pb-3">
        <p className="text-xs font-medium text-zinc-400 mb-1 uppercase tracking-wide">Common uses</p>
        <ul className="space-y-0.5">
          {info.commonUses.map((use) => (
            <li key={use} className="text-xs text-zinc-300 flex gap-1.5">
              <span className="text-zinc-600 shrink-0">·</span>
              {use}
            </li>
          ))}
        </ul>
      </div>

      {/* Identify + notes */}
      <div className="px-4 pb-4 pt-1 border-t border-zinc-800">
        <p className="text-xs text-zinc-400 leading-snug mt-2">
          <span className="text-zinc-500 font-medium">Identify: </span>
          {info.identify}
        </p>
        <p className="text-xs text-zinc-500 leading-snug mt-1.5">
          <span className="font-medium">Note: </span>
          {info.notes}
        </p>
      </div>
    </div>
  );
}

function ConfidenceBadge({ value }: { value: string }) {
  const n = Number(value);
  const color =
    n >= 80 ? "text-green-400 bg-green-400/10" :
    n >= 60 ? "text-yellow-400 bg-yellow-400/10" :
              "text-orange-400 bg-orange-400/10";
  return (
    <span className={`text-sm font-mono px-2.5 py-1 rounded-lg shrink-0 ${color}`}>
      {value}%
    </span>
  );
}
