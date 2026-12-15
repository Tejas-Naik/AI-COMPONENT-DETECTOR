// Server-only. Never import this file from client components.

export type Detection = {
  label: string;
  confidence: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

type RoboflowPrediction = {
  class: string;
  confidence: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

type RoboflowResponse = {
  predictions: RoboflowPrediction[];
  image: { width: number; height: number };
};

export type RoboflowResult = {
  detections: Detection[];
  imageWidth: number;
  imageHeight: number;
};

export async function callRoboflow(imageBase64: string): Promise<RoboflowResult> {
  const apiKey = process.env.ROBOFLOW_API_KEY;
  // ROBOFLOW_MODEL_ID format: "model-slug/version" e.g. "electronics-component-dtuwz/5"
  const modelId = process.env.ROBOFLOW_MODEL_ID;
  const baseUrl = process.env.ROBOFLOW_API_URL ?? "https://serverless.roboflow.com";

  if (!apiKey || !modelId) {
    throw new Error("ROBOFLOW_API_KEY and ROBOFLOW_MODEL_ID must be set in .env.local");
  }

  const url = `${baseUrl}/${modelId}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: imageBase64,
  });

  if (!response.ok) {
    throw new Error(`Roboflow API error: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as RoboflowResponse;

  const imageWidth = data.image?.width ?? 640;
  const imageHeight = data.image?.height ?? 480;

  return {
    detections: (data.predictions ?? []).map((p) => ({
      label: p.class,
      confidence: p.confidence,
      x: p.x,
      y: p.y,
      width: p.width,
      height: p.height,
    })),
    imageWidth,
    imageHeight,
  };
}
