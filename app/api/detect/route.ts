import { NextRequest, NextResponse } from "next/server";
import { detectWithClaude } from "@/lib/claude-vision";
import type { ComponentData } from "@/lib/claude-vision";

const MAX_BODY_BYTES = 2_500_000; // ~2.5 MB

export async function POST(request: NextRequest): Promise<NextResponse> {
  const contentType = request.headers.get("content-type") ?? "";
  if (
    !contentType.startsWith("application/x-www-form-urlencoded") &&
    !contentType.startsWith("text/plain")
  ) {
    return NextResponse.json(
      { error: "Content-Type must be application/x-www-form-urlencoded" },
      { status: 415 }
    );
  }

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Image too large (max ~2.5 MB base64)" },
      { status: 413 }
    );
  }

  if (!body.startsWith("data:image/") && !/^[A-Za-z0-9+/]/.test(body)) {
    return NextResponse.json(
      { error: "Body must be a base64-encoded image" },
      { status: 400 }
    );
  }

  // Strip data URL prefix if present — Claude expects raw base64
  const imageBase64 = body.replace(/^data:image\/\w+;base64,/, "");

  // Read optional width/height query params for bbox pixel conversion
  const { searchParams } = new URL(request.url);
  const w = parseInt(searchParams.get("w") ?? "1280", 10) || 1280;
  const h = parseInt(searchParams.get("h") ?? "720", 10) || 720;

  let result: Awaited<ReturnType<typeof detectWithClaude>>;
  try {
    result = await detectWithClaude(imageBase64);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Detection failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (!result.found) {
    return NextResponse.json({ component: null, detections: [] });
  }

  const { component } = result;
  const { cx, cy, w: bw, h: bh } = component.bbox;

  // Convert normalized fractions to pixel coords (center-based, same as Roboflow format)
  const detections = [
    {
      label: component.label,
      confidence: component.confidence,
      x: cx * w,
      y: cy * h,
      width: bw * w,
      height: bh * h,
    },
  ];

  // Return typed component data along with detections for overlay compatibility
  const responseComponent: ComponentData = component;

  return NextResponse.json({ component: responseComponent, detections });
}
