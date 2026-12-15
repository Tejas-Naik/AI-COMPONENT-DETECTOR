import Image from "next/image";
import type { ComponentInfo } from "@/lib/componentInfo";

type Props = {
  component: ComponentInfo;
};

export default function ComponentCard({ component }: Props) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-600 transition-colors">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 pb-3">
        <div className="shrink-0 w-14 h-10 flex items-center justify-center rounded-lg bg-zinc-800 p-1.5">
          <Image
            src={component.symbol}
            alt={`${component.name} circuit symbol`}
            width={56}
            height={40}
            className="w-full h-full object-contain invert"
          />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{component.name}</h3>
          <span className="text-xs text-zinc-500">{component.category}</span>
        </div>
      </div>

      {/* Function */}
      <p className="text-xs text-zinc-400 px-4 pb-3 leading-snug">{component.function}</p>

      {/* Uses */}
      <div className="px-4 pb-4 border-t border-zinc-800 pt-3">
        <p className="text-xs font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">Uses</p>
        <ul className="space-y-1">
          {component.commonUses.slice(0, 3).map((use) => (
            <li key={use} className="text-xs text-zinc-400 flex gap-1.5">
              <span className="text-zinc-600 shrink-0 mt-px">·</span>
              {use}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
