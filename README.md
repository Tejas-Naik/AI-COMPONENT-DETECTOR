# ComponentScan — AI Electronic Component Detector

A mobile-friendly web app that uses **Claude Sonnet AI vision** to identify electronic components from your phone camera. Take a photo of any component and the app tells you what it is, how it works, its key specifications, and common uses.

> **5th-Semester ECE Mini Project** — demonstrates multimodal AI, REST APIs, and modern web development.

---

## Live Demo

> **URL:** _(your Vercel URL)_
>
> HTTPS is required — the camera does not work over plain HTTP.

---

## Features

| Feature | Detail |
|---------|--------|
| Photo capture mode | Tap to capture a frame; AI analyses and navigates to a full result page |
| Live scan mode | Optional continuous scanning with bounding-box overlay |
| AI-powered identification | Claude Sonnet vision identifies 50+ component types from any angle |
| Detailed result page | Name, category, description, specifications table, uses, visual ID guide, notes |
| Upload fallback | Works when camera is blocked — pick any image from your gallery |
| Scan history | Previous scans stored in `localStorage` with thumbnails and links |
| Component library | 35+ components across 7 categories, searchable and filterable |
| Mobile-first dark UI | Animated landing page, glassmorphism cards, works at 375 px wide |

---

## Supported Component Categories

| Category | Examples |
|----------|---------|
| **Passive** | Resistor, Electrolytic Capacitor, Ceramic Capacitor, Tantalum Capacitor, Inductor, Crystal, Fuse |
| **Semiconductor** | Diode, Zener Diode, Schottky Diode, LED, NPN/PNP Transistor, N/P-ch MOSFET, JFET |
| **IC** | Op-Amp (741/LM358), 555 Timer, Voltage Regulator (7805), Logic Gates, Flip-Flop, Shift Register |
| **Electromechanical** | Relay, Active/Passive Buzzer, Push Button, Switch, Transformer |
| **Sensor** | LDR, NTC Thermistor, Hall Effect Sensor, IR Sensor, PIR Sensor |
| **RF & Comms** | RF Module, Antenna, Crystal Filter, BNC Connector |
| **Connector** | Pin Header, Berg Strip, USB Connector |

Because Claude is a large language model, it can identify components beyond this list too.

---

## How It Works

```
Phone browser (/scan)
  │
  ├─ getUserMedia({ facingMode:"environment", width:1920, height:1080 })
  │
  ├─ [Photo mode — default]
  │    └─ User taps Capture button
  │         └─ drawImage to canvas (downscale to ≤1280 px wide, JPEG q=0.7)
  │              └─ POST /api/detect?w=W&h=H   (base64 body, server-side key)
  │                   └─ Claude Sonnet 4.6  (multimodal vision model)
  │                        └─ Returns JSON: label, name, confidence, specs, uses, bbox…
  │                             └─ Save ScanRecord to localStorage
  │                                  └─ Navigate to /result?id=<id>
  │
  └─ [Live mode — optional toggle]
       └─ Frame captured every 1 s → POST /api/detect → overlay boxes + inline result card
```

The browser **never sees the Anthropic API key** — all Claude requests go through the Next.js route handler on the server.

---

## Architecture

```
/
├── app/
│   ├── layout.tsx              # nav, footer, metadata
│   ├── page.tsx                # animated landing page
│   ├── scan/page.tsx           # camera scanner page
│   ├── result/page.tsx         # full component detail page  ← NEW
│   ├── history/page.tsx        # scan history (links to result pages)
│   ├── library/page.tsx        # 35+ component library, searchable
│   └── api/detect/route.ts     # POST handler → Claude → normalized JSON
│
├── components/
│   ├── CameraScanner.tsx       # photo + live modes, upload fallback
│   └── DetectionOverlay.tsx    # canvas bounding boxes (live mode only)
│
├── lib/
│   ├── claude-vision.ts        # server-only: detectWithClaude()
│   ├── scan-storage.ts         # localStorage scan record helpers
│   └── roboflow.ts             # Detection type (kept for overlay compat)
│
└── public/
    └── symbols/                # SVG circuit symbols
```

---

## Local Setup

**Requirements:** Node.js 18+, an Anthropic account with API credits.

```bash
# 1. Clone
git clone <your-repo-url>
cd ai-component-detector

# 2. Install
npm install

# 3. Create env file (never commit this)
cp .env.example .env.local
# Edit .env.local:
#   ANTHROPIC_API_KEY=sk-ant-...

# 4. Run dev server
npm run dev
# → http://localhost:3000
```

**Camera on localhost:** Chrome and Firefox allow `getUserMedia` on `localhost` without HTTPS. Safari requires HTTPS even on localhost — use a Vercel preview URL.

**Testing from your phone on the same Wi-Fi:**
```bash
npm run dev -- --experimental-https
# or deploy a Vercel preview branch
```

---

## Deploy to Vercel

```
1. Push your code to GitHub.

2. Go to vercel.com → New Project → Import from GitHub.

3. Framework is auto-detected as Next.js — leave build settings at defaults.

4. Add Environment Variables (Settings → Environment Variables):
   ANTHROPIC_API_KEY = sk-ant-...   (from console.anthropic.com/settings/keys)

5. Click Deploy.

6. Open the HTTPS URL on your phone and test.
```

> **Never commit `.env.local`** — it is in `.gitignore`. Rotate your API key immediately if it was ever exposed in a chat or commit.

---

## AI Model Details

| Property | Value |
|----------|-------|
| Provider | Anthropic |
| Model | Claude Sonnet 4.6 (`claude-sonnet-4-6`) |
| Modality | Multimodal — text + image (vision) |
| Input | Base64 JPEG image (≤ 2.5 MB) |
| Output | Structured JSON: label, name, confidence, category, description, specs, uses, bbox |
| Approximate cost | ~$0.01 per scan |
| API key source | [console.anthropic.com](https://console.anthropic.com) |

Unlike a traditional object-detection model (YOLO), Claude is a large language model with vision. It understands component context, generates natural-language descriptions, and returns technical specifications from its training — not just a bounding box class label.

---

## Honest Limitations

- Claude identifies components **by visual appearance**. It cannot measure actual resistance, capacitance, or voltage values, and cannot test whether a part is functional.
- Accuracy improves when the **component fills the frame** — hold the phone 8–15 cm away from the component.
- A **plain white background** (e.g. white paper) produces significantly better results than a cluttered surface.
- Very tiny SMD components on a PCB may be misidentified — the app works best on through-hole components.
- Claude gives its best-effort answer; confidence below 60% indicates uncertainty.
- Each scan costs ~$0.01 in API credits (Claude Sonnet). $5 covers ~500 scans.

---

## Commands

```bash
npm run dev      # development server (http://localhost:3000)
npm run build    # production build + TypeScript check
npm run lint     # ESLint
npm start        # serve production build locally
```

---

## Viva Q&A

**Q1. What does this project do?**
It is a mobile web app that uses Claude Sonnet's vision API to identify electronic components from a phone camera photo. The user takes a picture of a component (resistor, capacitor, transistor, IC, etc.) and the app shows its name, category, technical specifications, common uses, and identification tips — without installing any native app.

**Q2. What technology stack did you use and why?**
Next.js (App Router) with TypeScript and Tailwind CSS, deployed on Vercel. Next.js lets us write both the frontend and the server-side API route in one project. TypeScript catches type errors at compile time. Vercel provides free HTTPS hosting, which the camera API requires.

**Q3. How does the AI detection actually work?**
The browser captures a video frame when the user taps Capture, draws it onto a `<canvas>` (downscaled to ≤1280 px wide, JPEG quality 0.7), and POSTs the base64 image to our `/api/detect` route handler. That route calls the Anthropic API with the image and a detailed system prompt. Claude Sonnet's vision model analyses the image and returns a structured JSON object containing the component type, description, specifications, and approximate bounding-box coordinates. The route normalises the bbox fractions to pixel coordinates and returns the data to the browser, which navigates to a full result page.

**Q4. Why Claude vision instead of a traditional YOLO model?**
We initially tested a YOLO-based model on Roboflow but it struggled to detect small loose components and was limited to 6 component types. Claude is a large multimodal language model: it identifies components it was never specifically fine-tuned on, generates natural-language descriptions, and returns technical specifications from its training. The tradeoff is higher per-inference cost (~$0.01 vs ~$0.001) and slightly slower response (~2–3 s), which is acceptable for a photo-capture workflow.

**Q5. What is a large multimodal model (LMM) and how does vision work?**
An LMM like Claude is trained on both text and images. The image is encoded into a sequence of patch tokens (similar to how BERT tokenises text), which are then processed alongside the text prompt by a transformer architecture. The model attends over both image patches and text tokens jointly, allowing it to reason about visual content in natural language. This is fundamentally different from YOLO, which is a purely convolutional network trained only for object detection.

**Q6. How do you keep the API key secret?**
The key is stored only in `.env.local`, which is listed in `.gitignore` and never committed. All Anthropic API requests are made server-side inside the Next.js route handler (`app/api/detect/route.ts`). The browser only ever calls our own `/api/detect` endpoint — the Anthropic key never appears in client-side code or network responses.

**Q7. How does the camera work in a web browser?**
The Web API `navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } })` requests access to the rear camera at high resolution. The stream is attached to a `<video>` element. When the user taps Capture, `canvas.getContext("2d").drawImage(video, ...)` captures a still frame, which is encoded with `canvas.toDataURL("image/jpeg", 0.7)` and sent to the server.

**Q8. What is the difference between photo mode and live mode?**
Photo mode (default) captures a single frame on user request and navigates to a full detail page. This is cost-efficient (~$0.01 per tap) and gives the user time to read detailed specs. Live mode captures and analyses a frame every second continuously, overlaying bounding boxes on the video in real time — useful for quick identification but costs more and shows less detail.

**Q9. How is scan history stored?**
Each scan result is saved as a `ScanRecord` object in the browser's `localStorage` using a timestamp-based key. The record includes the component data, a small thumbnail (base64 JPEG), and the captured image. No server or database is used — history is device-local and cleared with browser data.

**Q10. What would you add with more time?**
Resistor colour-band reading (canvas pixel sampling), OCR for IC part numbers (Tesseract.js), datasheet links via a parts database API, offline PWA support with a service worker, and a user-submitted training dataset to fine-tune a lightweight on-device model (TensorFlow.js) for faster and cheaper inference.
