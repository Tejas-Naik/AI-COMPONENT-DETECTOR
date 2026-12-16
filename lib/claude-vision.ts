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

const SYSTEM_PROMPT = `You are an expert electronics engineer. Analyze this image and identify any electronic component.

Cover ALL types: passive (resistor, capacitor, inductor, crystal), active (diode, LED, transistor, MOSFET, zener, schottky), ICs (op-amp, 555 timer, logic gates, flip-flops, voltage regulators, microcontrollers), electromechanical (relay, switch, buzzer, motor), sensors (LDR, thermistor, hall effect, IR sensor), connectors, RF components (antenna, RF module, filter), and ECE components.

Respond ONLY with valid JSON, no other text:
{
  "found": true,
  "label": "PascalCase like ElectrolyticCapacitor or NpnTransistor or ZenerDiode",
  "name": "Full human-readable name",
  "confidence": 0.95,
  "category": "Passive | Active | Semiconductor | IC | Electromechanical | Sensor | RF | Power | Connector",
  "description": "2-3 sentences explaining what it is and how it works",
  "specs": {
    "Specification Name": "value with units or typical range"
  },
  "uses": ["use 1", "use 2", "use 3", "use 4"],
  "identify": "Brief visual identification guide (colour bands, markings, shape, pins)",
  "notes": "Important polarity, safety, or handling note",
  "bbox": { "cx": 0.5, "cy": 0.5, "w": 0.4, "h": 0.4 }
}

For specs include the most relevant technical parameters:
- Resistor: Resistance Range, Power Rating, Tolerance, Type (through-hole/SMD)
- Capacitor: Capacitance Range, Voltage Rating, Type, Polarity
- LED: Color/Wavelength, Forward Voltage, Forward Current
- Diode: Forward Voltage Drop, Max Reverse Voltage, Current Rating
- Transistor: Type (NPN/PNP/N-ch MOSFET), Max Vce or Vds, Max Ic or Id, Package
- Op-Amp: Supply Voltage Range, Input Offset Voltage, Gain Bandwidth Product, Common Part Numbers
- 555 Timer: Supply Voltage Range, Output Current, Operating Modes
- Relay: Coil Voltage, Contact Configuration, Contact Current Rating
- Crystal: Frequency Range, Accuracy, Load Capacitance
- Voltage Regulator: Output Voltage, Max Input Voltage, Max Current
- LDR: Resistance Range (dark/light), Response Time
- Buzzer: Operating Voltage, Frequency, Type (active/passive)

If NO electronic component is visible: {"found": false}`;

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function detectWithClaude(
  imageBase64: string
): Promise<ClaudeVisionResult> {
  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 400,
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
            text: "Identify the electronic component in this image.",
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

  // Extract JSON in case Claude wraps it in markdown code fences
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
        w: 0.4,
        h: 0.4,
      },
    };

    return { found: true, component };
  } catch {
    return { found: false };
  }
}
