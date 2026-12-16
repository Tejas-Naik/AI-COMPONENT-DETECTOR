"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import DetectionOverlay from "@/components/DetectionOverlay";
import { saveScan } from "@/lib/scan-storage";
import type { Detection } from "@/lib/roboflow";
import type { ComponentData } from "@/lib/claude-vision";

const FRAME_INTERVAL_MS = 1000;
const MAX_CAPTURE_WIDTH = 1280;
const JPEG_QUALITY = 0.7;

type ScanMode = "photo" | "live";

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
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const requestInFlightRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const pendingThumbnailRef = useRef<string>("");
  const pendingTopLabelRef = useRef<string>("");
  const pendingCountRef = useRef<number>(0);
  const zoomRef = useRef<number>(1);

  const [mode, setMode] = useState<ScanMode>("photo");
  const [cameraError, setCameraError] = useState<CameraError | null>(
    detectCameraSupport
  );
  const [detections, setDetections] = useState<Detection[]>([]);
  const [captureSize, setCaptureSize] = useState<CaptureSize>({
    width: 1280,
    height: 720,
  });
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [stableDetection, setStableDetection] = useState<ComponentData | null>(
    null
  );
  const [zoom, setZoom] = useState(1);
  const [maxZoom, setMaxZoom] = useState(1);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showFlash, setShowFlash] = useState(false);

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
    zoomRef.current = 1;
  }, []);

  // ── Live mode: capture frame and detect ────────────────────────────────────
  const captureAndDetect = useCallback(async () => {
    if (requestInFlightRef.current) return;
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0)
      return;

    const scale = Math.min(1, MAX_CAPTURE_WIDTH / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    // Thumbnail for history
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = 120;
    thumbCanvas.height = Math.round((120 * h) / w);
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
      const res = await fetch(`/api/detect?w=${w}&h=${h}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: base64,
      });
      if (res.ok) {
        const data = (await res.json()) as {
          component: ComponentData | null;
          detections: Detection[];
        };
        const newDetections = data.detections ?? [];
        const newComponent = data.component ?? null;
        const newTopLabel = newDetections[0]?.label ?? "";

        setCaptureSize({ width: w, height: h });
        setDetections(newDetections);

        // Stability filter: only update result card after 2 consecutive same-label frames
        if (newTopLabel === pendingTopLabelRef.current) {
          pendingCountRef.current += 1;
          if (pendingCountRef.current >= 2) {
            setStableDetection(newComponent);
          }
        } else {
          pendingTopLabelRef.current = newTopLabel;
          pendingCountRef.current = 1;
          if (newTopLabel === "") setStableDetection(null);
        }
      }
    } catch {
      // keep last detections on network error
    } finally {
      requestInFlightRef.current = false;
    }
  }, []);

  const applyZoom = useCallback(async (level: number) => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({
        advanced: [{ zoom: level } as unknown as MediaTrackConstraintSet],
      });
    } catch {
      // hardware zoom not supported on this device
    }
  }, []);

  const cycleZoom = useCallback(async () => {
    const next = zoom >= maxZoom ? 1 : zoom + 1;
    zoomRef.current = next;
    setZoom(next);
    await applyZoom(next);
  }, [zoom, maxZoom, applyZoom]);

  const startCamera = useCallback(
    async (startLiveMode = false) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;

        const track = stream.getVideoTracks()[0];
        const caps = track.getCapabilities() as MediaTrackCapabilities & {
          zoom?: { max: number; min: number; step: number };
        };
        if (caps.zoom && caps.zoom.max > 1) {
          setMaxZoom(Math.min(Math.floor(caps.zoom.max), 4));
        }

        if (startLiveMode) {
          intervalRef.current = setInterval(captureAndDetect, FRAME_INTERVAL_MS);
        }
      } catch (err) {
        if (err instanceof DOMException) {
          if (
            err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError"
          ) {
            setCameraError("permission-denied");
          } else if (
            err.name === "NotFoundError" ||
            err.name === "DevicesNotFoundError"
          ) {
            setCameraError("no-camera");
          } else {
            setCameraError("generic");
          }
        } else {
          setCameraError("generic");
        }
      }
    },
    [captureAndDetect]
  );

  // Start camera when no errors and not in uploaded image mode
  useEffect(() => {
    if (cameraError !== null || uploadedImageUrl !== null) return;
    const liveMode = mode === "live";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    startCamera(liveMode);
    return stopCamera;
  }, [cameraError, uploadedImageUrl, mode, startCamera, stopCamera]);

  // ── Photo capture ──────────────────────────────────────────────────────────
  const handleCapture = useCallback(async () => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0)
      return;

    setPhotoError(null);
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 300);

    const scale = Math.min(1, MAX_CAPTURE_WIDTH / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");

    // Thumbnail (120px wide)
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = 120;
    thumbCanvas.height = Math.round((120 * h) / w);
    const thumbCtx = thumbCanvas.getContext("2d");
    if (thumbCtx) thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
    const thumbnail = thumbCtx ? thumbCanvas.toDataURL("image/jpeg", 0.5) : "";

    setIsDetecting(true);
    try {
      const res = await fetch(`/api/detect?w=${w}&h=${h}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: base64,
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setPhotoError(err.error ?? "Detection failed");
        return;
      }

      const data = (await res.json()) as {
        component: ComponentData | null;
        detections: Detection[];
      };

      const id = `scan_${Date.now()}`;
      saveScan({
        id,
        timestamp: Date.now(),
        thumbnail,
        capturedImage: dataUrl,
        component: data.component ?? null,
      });

      router.push(`/result?id=${id}`);
    } catch {
      setPhotoError("Network error — please try again.");
    } finally {
      setIsDetecting(false);
    }
  }, [router]);

  // ── Upload fallback (photo mode → result page) ─────────────────────────────
  const handleUpload = useCallback(
    (file: File, forLiveMode = false) => {
      if (!file.type.startsWith("image/")) return;

      if (!forLiveMode) {
        // Photo mode: process and navigate to result page
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          const img = new window.Image();
          img.onload = async () => {
            const canvas = captureCanvasRef.current ?? document.createElement("canvas");
            const scale = Math.min(1, MAX_CAPTURE_WIDTH / img.width);
            const w = Math.round(img.width * scale);
            const h = Math.round(img.height * scale);
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, w, h);

            const resizedDataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
            const base64 = resizedDataUrl.replace(/^data:image\/jpeg;base64,/, "");

            const thumbCanvas = document.createElement("canvas");
            thumbCanvas.width = 120;
            thumbCanvas.height = Math.round((120 * h) / w);
            const thumbCtx = thumbCanvas.getContext("2d");
            if (thumbCtx) thumbCtx.drawImage(canvas, 0, 0, 120, thumbCanvas.height);
            const thumbnail = thumbCtx ? thumbCanvas.toDataURL("image/jpeg", 0.5) : "";

            setIsDetecting(true);
            setPhotoError(null);
            try {
              const res = await fetch(`/api/detect?w=${w}&h=${h}`, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: base64,
              });

              if (!res.ok) {
                const err = (await res.json()) as { error?: string };
                setPhotoError(err.error ?? "Detection failed");
                return;
              }

              const data = (await res.json()) as {
                component: ComponentData | null;
                detections: Detection[];
              };

              const id = `scan_${Date.now()}`;
              saveScan({
                id,
                timestamp: Date.now(),
                thumbnail,
                capturedImage: dataUrl,
                component: data.component ?? null,
              });

              router.push(`/result?id=${id}`);
            } catch {
              setPhotoError("Network error — please try again.");
            } finally {
              setIsDetecting(false);
            }
          };
          img.src = dataUrl;
        };
        reader.readAsDataURL(file);
        return;
      }

      // Live mode upload flow
      stopCamera();
      setDetections([]);
      setStableDetection(null);
      setIsDetecting(true);

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setUploadedImageUrl(dataUrl);

        const img = new window.Image();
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

          try {
            const res = await fetch(`/api/detect?w=${w}&h=${h}`, {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: base64,
            });
            if (res.ok) {
              const data = (await res.json()) as {
                component: ComponentData | null;
                detections: Detection[];
              };
              setDetections(data.detections ?? []);
              setStableDetection(data.component ?? null);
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
    [router, stopCamera]
  );

  const switchToCamera = useCallback(() => {
    pendingTopLabelRef.current = "";
    pendingCountRef.current = 0;
    zoomRef.current = 1;
    setZoom(1);
    setMaxZoom(1);
    setUploadedImageUrl(null);
    setDetections([]);
    setStableDetection(null);
    setCameraError(null);
    setPhotoError(null);
  }, []);

  const retryCamera = useCallback(() => {
    pendingTopLabelRef.current = "";
    pendingCountRef.current = 0;
    zoomRef.current = 1;
    setZoom(1);
    setMaxZoom(1);
    setDetections([]);
    setStableDetection(null);
    setCameraError(null);
    setPhotoError(null);
  }, []);

  const toggleMode = useCallback(() => {
    stopCamera();
    setDetections([]);
    setStableDetection(null);
    pendingTopLabelRef.current = "";
    pendingCountRef.current = 0;
    setPhotoError(null);
    setUploadedImageUrl(null);
    setMode((prev) => (prev === "photo" ? "live" : "photo"));
    // The useEffect will restart the camera in the new mode
    setCameraError(null);
  }, [stopCamera]);

  // ── Upload preview mode (live mode only) ──────────────────────────────────
  if (uploadedImageUrl && mode === "live") {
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
              <span className="text-white text-sm animate-pulse">
                Detecting…
              </span>
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col gap-3 border-t border-zinc-800">
          {stableDetection ? (
            <LiveResultCard component={stableDetection} />
          ) : !isDetecting ? (
            <p className="text-center text-zinc-400 text-sm py-2">
              No components detected — try better lighting or a closer shot.
            </p>
          ) : null}
          <button
            onClick={switchToCamera}
            className="text-sm text-indigo-400 hover:text-indigo-300 py-2 text-center transition-colors"
          >
            Switch to live camera
          </button>
        </div>
        <canvas ref={captureCanvasRef} className="hidden" />
      </div>
    );
  }

  // ── Camera error / fallback ────────────────────────────────────────────────
  if (cameraError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="flex flex-col gap-2 max-w-xs">
          <p className="text-lg font-semibold">{errorTitle(cameraError)}</p>
          <p className="text-sm text-zinc-400">{errorMessage(cameraError)}</p>
        </div>
        <UploadButton onUpload={(f) => handleUpload(f, false)} />
        {cameraError !== "insecure-context" &&
          cameraError !== "not-supported" && (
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

  // ── Photo mode (default) ───────────────────────────────────────────────────
  if (mode === "photo") {
    return (
      <div className="flex-1 flex flex-col">
        {/* Viewfinder */}
        <div className="flex-1 relative bg-black overflow-hidden">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
            autoPlay
          />
          {/* Scan guide — corner brackets */}
          <ScanGuide />
          {/* Flash overlay */}
          {showFlash && (
            <div className="absolute inset-0 bg-white animate-flash pointer-events-none" />
          )}
          {/* Loading overlay */}
          {isDetecting && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="w-10 h-10 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <p className="text-white text-sm mt-3">Analyzing component…</p>
            </div>
          )}
          {/* Mode toggle */}
          <button
            onClick={toggleMode}
            className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5 text-xs text-white font-semibold border border-white/20 hover:bg-black/70 transition-colors"
          >
            LIVE
          </button>
          {maxZoom > 1 && (
            <button
              onClick={cycleZoom}
              className="absolute top-3 left-3 bg-black/50 rounded-full px-3 py-1 text-xs text-white font-semibold"
            >
              {zoom}×
            </button>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col items-center gap-3 py-5 px-4 border-t border-zinc-800">
          {photoError && (
            <p className="text-red-400 text-sm text-center">{photoError}</p>
          )}
          {/* Capture button */}
          <button
            onClick={handleCapture}
            disabled={isDetecting}
            aria-label="Capture photo"
            className="w-16 h-16 rounded-full bg-white border-4 border-zinc-400 shadow-lg hover:bg-zinc-100 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {/* Upload fallback */}
          <UploadButton onUpload={(f) => handleUpload(f, false)} />
        </div>
        <canvas ref={captureCanvasRef} className="hidden" />
      </div>
    );
  }

  // ── Live camera view ───────────────────────────────────────────────────────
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
        <ScanGuide />
        <div className="absolute top-3 left-10 flex items-center gap-1.5 bg-black/50 rounded-full px-2.5 py-1 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-white">Scanning</span>
        </div>
        {/* Mode toggle */}
        <button
          onClick={toggleMode}
          className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5 text-xs text-white font-semibold border border-white/20 hover:bg-black/70 transition-colors"
        >
          PHOTO
        </button>
        {maxZoom > 1 && (
          <button
            onClick={cycleZoom}
            className="absolute top-3 left-3 bg-black/50 rounded-full px-3 py-1 text-xs text-white font-semibold"
          >
            {zoom}×
          </button>
        )}
      </div>
      <div className="p-4 flex flex-col gap-3 border-t border-zinc-800">
        {stableDetection ? (
          <LiveResultCard component={stableDetection} />
        ) : (
          <p className="text-center text-zinc-400 text-sm py-2">
            Hold component{" "}
            <span className="text-zinc-200 font-medium">10–15 cm</span> from
            camera and centre it in the brackets
          </p>
        )}
        <UploadButton onUpload={(f) => handleUpload(f, true)} />
      </div>
      <canvas ref={captureCanvasRef} className="hidden" />
    </div>
  );
}

// ── Minimal result card for live mode ─────────────────────────────────────────
function LiveResultCard({ component }: { component: ComponentData }) {
  const confidence = (component.confidence * 100).toFixed(0);
  const confidenceColor =
    component.confidence >= 0.8
      ? "text-green-400 bg-green-400/10"
      : component.confidence >= 0.6
      ? "text-yellow-400 bg-yellow-400/10"
      : "text-red-400 bg-red-400/10";

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h2 className="text-base font-semibold">{component.name}</h2>
          <span className="text-xs text-zinc-500">{component.category}</span>
        </div>
        <span
          className={`text-sm font-mono px-2.5 py-1 rounded-lg shrink-0 ${confidenceColor}`}
        >
          {confidence}%
        </span>
      </div>
      <p className="text-sm text-zinc-300 leading-snug line-clamp-2">
        {component.description}
      </p>
    </div>
  );
}

function ScanGuide() {
  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
      <div className="relative w-48 h-48">
        <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-indigo-400 rounded-tl" />
        <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-indigo-400 rounded-tr" />
        <span className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-indigo-400 rounded-bl" />
        <span className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-indigo-400 rounded-br" />
      </div>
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
    generic: "Camera unavailable",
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
    generic:
      "Something went wrong starting the camera. Try reloading the page.",
  };
  return messages[error];
}
