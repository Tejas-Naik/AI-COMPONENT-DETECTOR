import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 text-center gap-6">
      <h1 className="text-3xl font-bold tracking-tight">AI Component Detector</h1>
      <p className="text-zinc-400 max-w-sm text-base leading-relaxed">
        Point your phone camera at an electronic component — resistor, capacitor, LED, and more — and get instant identification.
      </p>
      <Link
        href="/scan"
        className="mt-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-lg transition-colors"
      >
        Start Scanning
      </Link>
      <div className="flex gap-4 mt-4 text-sm text-zinc-500">
        <Link href="/library" className="hover:text-zinc-300 transition-colors">
          Browse Library
        </Link>
        <span>·</span>
        <Link href="/history" className="hover:text-zinc-300 transition-colors">
          View History
        </Link>
      </div>
    </div>
  );
}
