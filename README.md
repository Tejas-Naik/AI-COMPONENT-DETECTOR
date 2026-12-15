# AI Electronic Component Detector

A mobile-friendly web app that uses a hosted AI model to identify electronic components from your phone camera in real time.

Point your rear camera at a resistor, capacitor, LED, diode, or transistor and the app draws a bounding box around it and shows the component's name, function, circuit symbol, and common uses.

> **5th-Semester ECE Mini Project** — built to demonstrate computer vision, REST APIs, and modern web development.

---

## Live Demo

> **URL:** _(fill in your Vercel URL after deploying)_
>
> HTTPS is required — the camera does not work over plain HTTP.

---

## Features

| Feature | Detail |
|---------|--------|
| Live camera scan | Rear camera via `getUserMedia`, captures one frame per second |
| Bounding-box overlay | Boxes and confidence labels drawn on a canvas over the video |
| Result card | Component name, function, circuit symbol, common uses, identify tip |
| Upload fallback | Works when camera is blocked or unavailable |
| Scan history | Last 50 scans stored in `localStorage` with thumbnails |
| Component library | Browse all 6 supported components |
| Mobile-first UI | Dark theme, big tap targets, works at 375 px wide |

---

## Supported Components

| Label (from model) | Canonical name |
|--------------------|---------------|
| `resistor` | Resistor |
| `LED` | LED |
| `Diode` | Diode |
| `Transistor` | Transistor |
| `ceramic capacitors ` | Ceramic Capacitor |
| `electrolytic capacitor` | Electrolytic Capacitor |

---

## How It Works

```
Phone browser (/scan)
  │
  ├─ getUserMedia({ facingMode:"environment" }) → <video>
  │
  └─ every ~1 s
       └─ drawImage to canvas  (downscale to ≤640 px wide, JPEG q=0.7)
            └─ POST /api/detect   (base64 body, server-side API key)
                 └─ Roboflow Serverless API
                      electronics-component-dtuwz / version 5
                      └─ { predictions: [{ class, confidence, x,y,w,h }] }
                           └─ normalize → filter confidence ≥ 0.5
                                └─ draw overlay boxes
                                └─ show ResultCard (componentInfo lookup)
                                └─ save to localStorage history
```

The browser **never sees the API key** — all Roboflow requests go through the Next.js route handler on the server.

---

## Architecture

```
/
├── app/
│   ├── layout.tsx          # nav, footer, metadata
│   ├── page.tsx            # home / landing
│   ├── scan/page.tsx       # camera scanner (dynamic import, ssr:false)
│   ├── history/page.tsx    # localStorage scan history
│   ├── library/page.tsx    # component library grid
│   └── api/detect/route.ts # POST handler → Roboflow → normalized JSON
│
├── components/
│   ├── CameraScanner.tsx   # camera setup, frame loop, upload fallback
│   ├── DetectionOverlay.tsx# canvas bounding boxes (object-cover coords)
│   ├── ResultCard.tsx      # full component info card
│   └── ComponentCard.tsx   # library page card
│
├── lib/
│   ├── roboflow.ts         # server-only: callRoboflow()
│   ├── componentInfo.ts    # alias map, getComponentByLabel()
│   └── history.ts          # localStorage helpers (try/catch)
│
├── data/
│   └── components.json     # 6 component entries (function, uses, notes…)
│
└── public/
    └── symbols/            # 6 SVG circuit symbols
```

---

## Local Setup

**Requirements:** Node.js 18+, a Roboflow account (free tier is enough).

```bash
# 1. Clone
git clone <your-repo-url>
cd <repo-folder>

# 2. Install
npm install

# 3. Create env file  (never commit this)
cp .env.example .env.local
# Edit .env.local and fill in:
#   ROBOFLOW_API_KEY=your_key_here
#   ROBOFLOW_MODEL_ID=electronics-component-dtuwz/5

# 4. Run dev server
npm run dev
# → http://localhost:3000
```

**Camera on localhost:** Chrome and Firefox allow `getUserMedia` on `localhost` without HTTPS. Safari requires HTTPS even on localhost — use a Vercel preview URL instead.

**Testing from your phone on the same Wi-Fi:**
```bash
npm run dev -- --experimental-https
# or deploy a Vercel preview branch
```

---

## Deploy to Vercel

```
1. Push your code to a GitHub repository.

2. Go to vercel.com → New Project → Import from GitHub.

3. Framework is auto-detected as Next.js — leave all build settings at defaults.

4. Add Environment Variables (Settings → Environment Variables):

   ROBOFLOW_API_KEY     =  <your private Roboflow API key>
   ROBOFLOW_MODEL_ID    =  electronics-component-dtuwz/5

5. Click Deploy.

6. Open the HTTPS URL on your phone and test the camera.
```

> **Rotate your API key** if it was ever pasted in plaintext (e.g., in a chat or commit). Generate a new one at roboflow.com → Settings → API.

---

## Model Details

| Property | Value |
|----------|-------|
| Model name | Electronics Component |
| Roboflow ID | `components-uncfj/electronics-component-dtuwz` |
| Version used | 5 |
| Inference endpoint | `https://serverless.roboflow.com/electronics-component-dtuwz/5` |
| Classes | Diode, LED, Transistor, ceramic capacitors, electrolytic capacitor, resistor |
| Training images | 128 |
| Architecture | ONNX fp32 (hosted by Roboflow Serverless) |
| License | **Public Domain** |

Dataset published on [Roboflow Universe](https://universe.roboflow.com/components-uncfj/electronics-component-dtuwz) by workspace `components-uncfj`.

---

## Honest Limitations

- The camera identifies a component's **type by appearance only**. It cannot measure resistance, capacitance, voltage rating, or test whether a part works.
- Accuracy depends heavily on **lighting and background**. Place components on a plain white surface for best results.
- The model was trained on 128 images — detection may fail on unusual packages (SMD, TO-220, etc.) or unusual angles.
- Some Roboflow models were trained on PCB boards; this one may perform differently on loose components.
- The API key has a free-tier rate limit (~10,000 requests/month on Roboflow's free plan).

---

## Commands

```bash
npm run dev      # development server (http://localhost:3000)
npm run build    # production build
npm run lint     # ESLint check
npm start        # serve production build locally
```

---

## Viva Q&A

**Q1. What does this project do?**
It's a mobile web app that uses a hosted object-detection AI model to identify common electronic components (resistors, capacitors, LEDs, diodes, transistors) from a live phone camera feed, without installing any native app.

**Q2. What technology stack did you use and why?**
Next.js (App Router) with TypeScript and Tailwind CSS, deployed on Vercel. Next.js lets us write both the frontend and the server-side API route in one project. TypeScript catches type errors at compile time. Vercel provides free HTTPS hosting, which the camera API requires.

**Q3. How does the AI detection actually work?**
The browser captures a video frame every second, draws it onto a `<canvas>`, and encodes it as a base64 JPEG (≤640 px wide). It POSTs this to our `/api/detect` route handler. That route forwards the image to Roboflow's serverless inference API, which runs a YOLO object-detection model and returns bounding-box coordinates with class labels and confidence scores. We filter detections below 0.5 confidence and return the rest as JSON.

**Q4. What is YOLO and how does object detection work?**
YOLO (You Only Look Once) is a single-pass convolutional neural network that divides the image into a grid, predicts bounding boxes and class probabilities for each cell simultaneously, then applies non-maximum suppression to remove overlapping boxes. It is much faster than older two-stage detectors because it processes the whole image in one forward pass.

**Q5. Why use a hosted model instead of training your own?**
Training a good object-detection model requires hundreds or thousands of labeled images, significant GPU compute time, and deep ML expertise. Using a pre-trained, hosted model on Roboflow lets us build a working product quickly and focus on the application layer. The model license is Public Domain so there are no restrictions.

**Q6. How do you keep the API key secret?**
The key is stored only in `.env.local`, which is listed in `.gitignore` and never committed. All Roboflow requests are made server-side inside the Next.js route handler (`app/api/detect/route.ts`). The browser only ever calls our own `/api/detect` endpoint and never sees the Roboflow key.

**Q7. How does the camera work in a web browser?**
The Web API `navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })` requests access to the rear camera. The stream is attached to a `<video>` element. We call `canvas.getContext("2d").drawImage(video, ...)` once per second to capture a still frame, then encode it with `canvas.toDataURL("image/jpeg", 0.7)`.

**Q8. What are the limitations of your system?**
The model identifies component type by shape and appearance — it cannot measure values (resistance, capacitance) or verify if a part is functional. Accuracy drops with poor lighting, cluttered backgrounds, unusual package types (SMD, TO-220), or angles the model was not trained on. The free Roboflow plan has a monthly inference limit.

**Q9. How is scan history stored?**
In the browser's `localStorage` as a JSON array (max 50 entries). Each entry stores the label, confidence, a 120 px wide thumbnail (base64 JPEG), and a Unix timestamp. No server or database is used — history is device-local and clears with browser data.

**Q10. What would you add with more time?**
Resistor colour-band reading (using canvas pixel sampling), OCR for IC part numbers (Tesseract.js), datasheet links, offline support as a PWA, and training a custom model on a larger, more diverse dataset to improve accuracy on loose components.
