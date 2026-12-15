"use client";

import { useEffect, useRef } from "react";
import type { Detection } from "@/lib/roboflow";

type Props = {
  detections: Detection[];
  captureWidth: number;
  captureHeight: number;
  fitMode: "cover" | "contain";
};

export default function DetectionOverlay({
  detections,
  captureWidth,
  captureHeight,
  fitMode,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const displayW = canvas.offsetWidth;
    const displayH = canvas.offsetHeight;

    canvas.width = displayW * dpr;
    canvas.height = displayH * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, displayW, displayH);

    if (!detections.length || !captureWidth || !captureHeight) return;

    // Compute scale + offset to match CSS object-fit behaviour
    const scaleW = displayW / captureWidth;
    const scaleH = displayH / captureHeight;
    const scale = fitMode === "cover" ? Math.max(scaleW, scaleH) : Math.min(scaleW, scaleH);
    const offsetX = (displayW - captureWidth * scale) / 2;
    const offsetY = (displayH - captureHeight * scale) / 2;

    ctx.lineWidth = 2;
    ctx.font = "13px system-ui, sans-serif";

    for (const d of detections) {
      const x = offsetX + (d.x - d.width / 2) * scale;
      const y = offsetY + (d.y - d.height / 2) * scale;
      const w = d.width * scale;
      const h = d.height * scale;

      ctx.strokeStyle = "#3B82F6";
      ctx.strokeRect(x, y, w, h);

      const label = `${d.label}  ${(d.confidence * 100).toFixed(0)}%`;
      const textW = ctx.measureText(label).width;
      ctx.fillStyle = "#3B82F6";
      ctx.fillRect(x, y - 22, textW + 8, 22);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, x + 4, y - 6);
    }
  }, [detections, captureWidth, captureHeight, fitMode]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
