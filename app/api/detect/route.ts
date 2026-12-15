import { NextRequest, NextResponse } from "next/server";
import { callRoboflow } from "@/lib/roboflow";

const CONFIDENCE_THRESHOLD = 0.65;
const MIN_BOX_AREA_FRACTION = 0.015; // ignore detections smaller than 1.5 % of image area
const MAX_BODY_BYTES = 1_500_000; // ~1.5 MB

export async function POST(request: NextRequest): Promise<NextResponse> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("application/x-www-form-urlencoded") &&
      !contentType.startsWith("text/plain")) {
    return NextResponse.json({ error: "Content-Type must be application/x-www-form-urlencoded" }, { status: 415 });
  }

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Image too large (max ~1.5 MB base64)" }, { status: 413 });
  }

  if (!body.startsWith("data:image/") && !/^[A-Za-z0-9+/]/.test(body)) {
    return NextResponse.json({ error: "Body must be a base64-encoded image" }, { status: 400 });
  }

  // Strip data URL prefix if present — Roboflow expects raw base64
  const imageBase64 = body.replace(/^data:image\/\w+;base64,/, "");

  let result: Awaited<ReturnType<typeof callRoboflow>>;
  try {
    result = await callRoboflow(imageBase64);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Detection failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const imageArea = result.imageWidth * result.imageHeight;
  const minBoxArea = imageArea * MIN_BOX_AREA_FRACTION;

  const filtered = result.detections
    .filter((d) => d.confidence >= CONFIDENCE_THRESHOLD && d.width * d.height >= minBoxArea)
    .sort((a, b) => b.confidence - a.confidence);

  return NextResponse.json({ detections: filtered });
}
