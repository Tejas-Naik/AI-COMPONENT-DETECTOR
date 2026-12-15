"use client";
import dynamic from "next/dynamic";

const CameraScanner = dynamic(() => import("@/components/CameraScanner"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm">
      Initializing camera…
    </div>
  ),
});

export default function ScanPage() {
  return <CameraScanner />;
}
