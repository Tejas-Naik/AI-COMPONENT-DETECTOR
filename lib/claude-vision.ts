// Server-only. Never import from client components.
import Anthropic from "@anthropic-ai/sdk";

export type ComponentData = {
  label: string;
  name: string;
  confidence: number;
  category: string;
  description: string;
  specs: Record<string, string>;
  uses: string[];
  identify: string;
  notes: string;
  bbox: { cx: number; cy: number; w: number; h: number };
};

export type ClaudeVisionResult =
  | { found: false }
  | { found: true; component: ComponentData };

const SYSTEM_PROMPT = `You are an expert electronics engineer with exceptional vision. Your job is to identify electronic components in photos taken by students.

CRITICAL RULES:
1. Components will often appear SMALL in the frame — this is completely normal. Look carefully at every part of the image.
2. ALWAYS try to identify the component even if it looks tiny, blurry, far away, or at an angle.
3. Only return {"found": false} if the image has absolutely ZERO electronics (e.g. blank wall, food, person with no components in frame).
4. When in doubt, make your BEST guess — a confident identification attempt is always better than refusing.
5. Even a component that occupies just 5% of the image should be identified.

Component types: resistor, capacitor (electrolytic/ceramic/tantalum), inductor, crystal oscillator, diode (standard/zener/schottky), LED, transistor (NPN/PNP BJT, N/P-channel MOSFET, JFET), op-amp IC, 555 timer, logic gate IC, voltage regulator, microcontroller, relay, buzzer, switch, push button, LDR, thermistor, hall effect sensor, IR sensor, PIR sensor, RF module, antenna, transformer, fuse, potentiometer, optocoupler, 7-segment display.

Respond ONLY with valid JSON, no other text:
{
  "found": true,
  "label": "PascalCase e.g. ElectrolyticCapacitor, NpnTransistor, ZenerDiode, NChannelMosfet",
  "name": "Full human-readable name",
  "confidence": 0.85,
  "category": "Passive | Active | Semiconductor | IC | Electromechanical | Sensor | RF | Power | Connector",
  "description": "2-3 sentences: what it is, how it works, what makes it recognisable",
  "specs": {
    "Specification Name": "value with units or typical range"
  },
  "uses": ["use 1", "use 2", "use 3", "use 4"],
  "identify": "Visual ID tips: colour, shape, markings, pin count, package type",
  "notes": "Key polarity, safety, or handling note (keep brief)",
  "bbox": { "cx": 0.5, "cy": 0.5, "w": 0.3, "h": 0.3 }
}

Specs guide (include the most relevant 3-5 for the identified component):
- Resistor: Resistance Range, Power Rating, Tolerance, Type
- Capacitor: Capacitance Range, Voltage Rating, Type, Polarity
- LED: Colour, Forward Voltage, Forward Current
- Diode: Forward Voltage, Max Reverse Voltage, Current Rating
- Transistor: Type, Max Vce/Vds, Max Ic/Id, Package
- Op-Amp: Supply Voltage, GBW Product, Common ICs (LM741/LM358)
- 555 Timer: Supply Voltage Range, Operating Modes, Max Frequency
- Relay: Coil Voltage, Contact Configuration, Contact Rating
- Crystal: Frequency Range, Load Capacitance, Accuracy
- Voltage Regulator: Output Voltage, Max Input Voltage, Max Current
- LDR: Dark Resistance, Bright Resistance, Response Time
- Buzzer: Operating Voltage, Frequency, Type (active/passive)
- MOSFET: Type, Vgs(th), Id(max), Rds(on)

For bbox: estimate where the component is as fractions of image dimensions (0.0=top-left corner, 1.0=bottom-right corner). cx and cy are the center point. w and h are the component size relative to the full image.

If the image truly contains NO electronic component whatsoever: {"found": false}`;

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function detectWithClaude(
  imageBase64: string
): Promise<ClaudeVisionResult> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY environment variable is not set");
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: imageBase64,
            },
          },
          {
            type: "text",
            text: "Look carefully at this image. Even if the electronic component appears small, identify it. What component is this?",
          },
        ],
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    return { found: false };
  }

  const rawText = textBlock.text.trim();

  // Extract JSON even if Claude wraps it in markdown code fences
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { found: false };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;

    if (!parsed.found) {
      return { found: false };
    }

    const component: ComponentData = {
      label: (parsed.label as string) ?? "UnknownComponent",
      name: (parsed.name as string) ?? "Unknown Component",
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.5,
      category: (parsed.category as string) ?? "Unknown",
      description: (parsed.description as string) ?? "",
      specs: (parsed.specs as Record<string, string>) ?? {},
      uses: Array.isArray(parsed.uses) ? (parsed.uses as string[]) : [],
      identify: (parsed.identify as string) ?? "",
      notes: (parsed.notes as string) ?? "",
      bbox: (parsed.bbox as ComponentData["bbox"]) ?? {
        cx: 0.5,
        cy: 0.5,
        w: 0.3,
        h: 0.3,
      },
    };

    return { found: true, component };
  } catch {
    return { found: false };
  }
}
