"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import DetectionOverlay from "@/components/DetectionOverlay";
import ResultCard from "@/components/ResultCard";
import { addHistoryEntry } from "@/lib/history";
import type { Detection } from "@/lib/roboflow";

const FRAME_INTERVAL_MS = 1000;
const MAX_CAPTURE_WIDTH = 640;
const JPEG_QUALITY = 0.7;

type CameraError =
  | "permission-denied"
  | "no-camera"
  | "insecure-context"
  | "not-supported"
  | "generic";

type CaptureSize = { width: number; height: number };

// Synchronous check runs once at init time — avoids setState-in-effect lint error
function detectCameraSupport(): CameraError | null {
  if (typeof window === "undefined") return null;
  if (!navigator.mediaDevices?.getUserMedia) {
    return window.isSecureContext ? "not-supported" : "insecure-context";
  }
  return null;
}

export default function CameraScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const requestInFlightRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const lastSavedLabelRef = useRef<string>("");
  const pendingThumbnailRef = useRef<string>("");
  const pendingTopLabelRef = useRef<string>("");
  const pendingCountRef = useRef<number>(0);

  // Lazy initial state: sync support check runs once, never inside an effect
  const [cameraError, setCameraError] = useState<CameraError | null>(detectCameraSupport);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [captureSize, setCaptureSize] = useState<CaptureSize>({ width: 640, height: 480 });
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [stableDetections, setStableDetections] = useState<Detection[]>([]);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const captureAndDetect = useCallback(async () => {
    if (requestInFlightRef.current) return;
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) return;

    const scale = Math.min(1, MAX_CAPTURE_WIDTH / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    // Capture a small thumbnail now, before the async API call overwrites the canvas
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = 120;
    thumbCanvas.height = Math.round(120 * h / w);
    const thumbCtx = thumbCanvas.getContext("2d");
    if (thumbCtx) {
      thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
      pendingThumbnailRef.current = thumbCanvas.toDataURL("image/jpeg", 0.5);
    }

    const base64 = canvas
      .toDataURL("image/jpeg", JPEG_QUALITY)
      .replace(/^data:image\/jpeg;base64,/, "");

    requestInFlightRef.current = true;
    try {
      const res = await fetch("/api/detect", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: base64,
      });
      if (res.ok) {
        const data = (await res.json()) as { detections: Detection[] };
        const newDetections = data.detections ?? [];
        const newTopLabel = newDetections[0]?.label ?? "";
        // Update overlay immediately for responsive feel
        setCaptureSize({ width: w, height: h });
        setDetections(newDetections);
        // Stability filter: only update ResultCard after 2 consecutive same-label frames
        if (newTopLabel === pendingTopLabelRef.current) {
          pendingCountRef.current += 1;
          if (pendingCountRef.current >= 2) {
            setStableDetections(newDetections);
          }
        } else {
          pendingTopLabelRef.current = newTopLabel;
          pendingCountRef.current = 1;
          if (newTopLabel === "") setStableDetections([]);
        }

        // Save to history when a new distinct component is detected
        const top = newDetections[0];
        if (top && top.label !== lastSavedLabelRef.current) {
          lastSavedLabelRef.current = top.label;
          addHistoryEntry({
            id: `${Date.now()}`,
            label: top.label,
            confidence: top.confidence,
            thumbnail: pendingThumbnailRef.current,
            timestamp: Date.now(),
          });
        }
      }
    } catch {
      // keep last detections on network error
    } finally {
      requestInFlightRef.current = false;
    }
  }, []);

  // startCamera only sets state asynchronously (all setState calls are after await)
  // so it is safe to call from useEffect without triggering the setState-in-effect rule
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      intervalRef.current = setInterval(captureAndDetect, FRAME_INTERVAL_MS);
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setCameraError("permission-denied");
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setCameraError("no-camera");
        } else {
          setCameraError("generic");
        }
      } else {
        setCameraError("generic");
      }
    }
  }, [captureAndDetect]);

  // Effect runs when cameraError is null (no support issue) and no uploaded image is showing
  // Clears cleanly on unmount via stopCamera
  useEffect(() => {
    if (cameraError !== null || uploadedImageUrl !== null) return;
    // setState calls in startCamera only happen in async error handlers, not synchronously
    // eslint-disable-next-line react-hooks/set-state-in-effect
    startCamera();
    return stopCamera;
  }, [cameraError, uploadedImageUrl, startCamera, stopCamera]);

  const handleUpload = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      stopCamera();
      setDetections([]);
      setIsDetecting(true);

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setUploadedImageUrl(dataUrl);

        const img = new Image();
        img.onload = async () => {
          const canvas = captureCanvasRef.current;
          if (!canvas) return;

          const scale = Math.min(1, MAX_CAPTURE_WIDTH / img.width);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          canvas.width = w;
          canvas.height = h;
          setCaptureSize({ width: w, height: h });

          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, w, h);

          const base64 = canvas
            .toDataURL("image/jpeg", JPEG_QUALITY)
            .replace(/^data:image\/jpeg;base64,/, "");

          // Thumbnail for history: downscale the uploaded image to 120px wide
          const thumbCanvas = document.createElement("canvas");
          thumbCanvas.width = 120;
          thumbCanvas.height = Math.round(120 * h / w);
          const thumbCtx = thumbCanvas.getContext("2d");
          if (thumbCtx) thumbCtx.drawImage(canvas, 0, 0, 120, thumbCanvas.height);
          const uploadThumb = thumbCtx ? thumbCanvas.toDataURL("image/jpeg", 0.5) : "";

          try {
            const res = await fetch("/api/detect", {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: base64,
            });
            if (res.ok) {
              const data = (await res.json()) as { detections: Detection[] };
              const uploadDetections = data.detections ?? [];
              setDetections(uploadDetections);
              setStableDetections(uploadDetections);
              const top = uploadDetections[0];
              if (top) {
                addHistoryEntry({
                  id: `${Date.now()}`,
                  label: top.label,
                  confidence: top.confidence,
                  thumbnail: uploadThumb,
                  timestamp: Date.now(),
                });
              }
            }
          } catch {
            // ignore
          } finally {
            setIsDetecting(false);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [stopCamera]
  );

  const switchToCamera = useCallback(() => {
    lastSavedLabelRef.current = "";
    pendingTopLabelRef.current = "";
    pendingCountRef.current = 0;
    setUploadedImageUrl(null);
    setDetections([]);
    setStableDetections([]);
    setCameraError(null);
  }, []);

  const retryCamera = useCallback(() => {
    pendingTopLabelRef.current = "";
    pendingCountRef.current = 0;
    setDetections([]);
    setStableDetections([]);
    setCameraError(null);
  }, []);

  const topDetection = detections[0] ?? null;
  const stableTopDetection = stableDetections[0] ?? null;

  // ── Upload preview mode ──────────────────────────────────────────────────
  if (uploadedImageUrl) {
    return (
      <div className="flex-1 flex flex-col">
        <div className="flex-1 relative bg-black overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={uploadedImageUrl}
            alt="Uploaded component"
            className="w-full h-full object-contain"
          />
          <DetectionOverlay
            detections={detections}
            captureWidth={captureSize.width}
            captureHeight={captureSize.height}
            fitMode="contain"
          />
          {isDetecting && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <span className="text-white text-sm animate-pulse">Detecting…</span>
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col gap-3 border-t border-zinc-800">
          {topDetection ? (
            <ResultCard detection={topDetection} />
          ) : !isDetecting ? (
            <p className="text-center text-zinc-400 text-sm py-2">
              No components detected — try better lighting or a closer shot.
            </p>
          ) : null}
          <button
            onClick={switchToCamera}
            className="text-sm text-blue-400 hover:text-blue-300 py-2 text-center transition-colors"
          >
            Switch to live camera
          </button>
        </div>
        <canvas ref={captureCanvasRef} className="hidden" />
      </div>
    );
  }

  // ── Camera error / fallback ──────────────────────────────────────────────
  if (cameraError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="flex flex-col gap-2 max-w-xs">
          <p className="text-lg font-semibold">{errorTitle(cameraError)}</p>
          <p className="text-sm text-zinc-400">{errorMessage(cameraError)}</p>
        </div>
        <UploadButton onUpload={handleUpload} />
        {cameraError !== "insecure-context" && cameraError !== "not-supported" && (
          <button
            onClick={retryCamera}
            className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Try camera again
          </button>
        )}
        <canvas ref={captureCanvasRef} className="hidden" />
      </div>
    );
  }

  // ── Live camera view ─────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col">
      <div className="flex-1 relative bg-black overflow-hidden">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
          autoPlay
        />
        <DetectionOverlay
          detections={detections}
          captureWidth={captureSize.width}
          captureHeight={captureSize.height}
          fitMode="cover"
        />
        <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/50 rounded-full px-2.5 py-1 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-white">Scanning</span>
        </div>
      </div>
      <div className="p-4 flex flex-col gap-3 border-t border-zinc-800">
        {stableTopDetection ? (
          <ResultCard detection={stableTopDetection} />
        ) : (
          <p className="text-center text-zinc-400 text-sm py-2">
            Point the camera at an electronic component…
          </p>
        )}
        <UploadButton onUpload={handleUpload} />
      </div>
      <canvas ref={captureCanvasRef} className="hidden" />
    </div>
  );
}

function UploadButton({ onUpload }: { onUpload: (file: File) => void }) {
  return (
    <label className="flex items-center justify-center gap-2 py-2 text-sm text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors select-none">
      <PhotoIcon />
      Upload a photo instead
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}

function PhotoIcon() {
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
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

function errorTitle(error: CameraError): string {
  const titles: Record<CameraError, string> = {
    "permission-denied": "Camera access denied",
    "no-camera": "No camera found",
    "insecure-context": "HTTPS required",
    "not-supported": "Camera not supported",
    "generic": "Camera unavailable",
  };
  return titles[error];
}

function errorMessage(error: CameraError): string {
  const messages: Record<CameraError, string> = {
    "permission-denied":
      "Allow camera access in your browser settings, then tap 'Try camera again'.",
    "no-camera":
      "No camera was detected on this device. Use the upload option below.",
    "insecure-context":
      "Camera access requires HTTPS. Use the Vercel preview URL or localhost.",
    "not-supported":
      "Your browser doesn't support camera access. Try Chrome or Safari.",
    "generic":
      "Something went wrong starting the camera. Try reloading the page.",
  };
  return messages[error];
}
