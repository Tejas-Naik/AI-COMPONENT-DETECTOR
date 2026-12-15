LAUDE.md — AI Electronic Component Detector (Next.js Web App)
What we're building

A mobile-friendly website (not a native app) where a user points their phone camera at an electronic component and the site identifies it and shows its details (name, function, symbol, typical uses, pinout/markings notes).

This is a 5th-semester ECE mini project. It must be simple enough to explain in a viva, work reliably in a live demo, and be finished in about 2 weeks.

Hard decisions (do not revisit unless I ask)
Next.js (App Router) + TypeScript + Tailwind CSS. No Flutter, no Android Studio, no Firebase.
We do NOT train a model. We use a pre-trained, hosted object-detection model from Roboflow Universe, called through our own Next.js API route.
The Roboflow API key stays server-side only. It is never sent to the browser, never committed to git.
Deploy target: Vercel (HTTPS is required for camera access).
No database in v1. Scan history lives in localStorage.
v1 scope (build only this)
Home page with a short intro and a "Start scanning" button.
Scan page: live rear camera, captures a frame about once per second, sends it to /api/detect, draws boxes and labels over the video.
Result card for the top detection: component name, confidence, function, symbol, common uses, notes.
"Upload photo" fallback if the live camera fails or is denied.
History page: previous scans (name, time, thumbnail) from localStorage, with a clear-history button.
Components library page: list of every supported component and its details.
Out of scope for v1 (only if I ask later)

Resistor colour-band reading, IC OCR (Tesseract.js), datasheet links, voice output, offline mode / PWA, user accounts, training our own model.

Honest limitations (show these in the UI footer and README)
The camera can identify a component's type from how it looks. It cannot tell whether a part works or measure its real value.
Accuracy depends on the chosen model and on lighting and background. Some Roboflow models were trained on PCB boards and may do worse on loose components.
Model selection (Phase 1 decides this)

Candidate hosted models to test with real phone photos before committing:

https://universe.roboflow.com/components-uncfj/electronics-component-dtuwz (6 classes: Diode, LED, Transistor, ceramic capacitors, electrolytic capacitor, resistor)
https://universe.roboflow.com/ecompdetection/electronics-component-detection (large dataset, serverless API)
https://universe.roboflow.com/deeplearning-uqira/electronic-component-fcj92 (resistor, capacitor, diode)
https://universe.roboflow.com/alexandras-workspace-z4yr3/electronic_components_detection (YOLOv11 small, CC BY 4.0)

Rules:

Read the model page's Deploy / code snippet for the exact endpoint, model ID, version, and request format. Do not guess the API shape from memory.
Store the choice in env vars, so swapping a model is a one-line change:
ROBOFLOW_API_KEY
ROBOFLOW_MODEL_ID (for example workspace-model/3)
ROBOFLOW_API_URL (optional)
Check each model's licence and credit it in the README.
Architecture
Browser (/scan)
getUserMedia (rear camera) -> <video>
every ~1s: draw frame to canvas -> JPEG (max ~640px wide) -> POST /api/detect
receive predictions -> draw boxes on overlay canvas -> show result card
|
Next.js route handler: app/api/detect/route.ts
validates the image (type, size limit)
forwards it to Roboflow with the server-side API key
returns a trimmed, normalized JSON: [{ label, confidence, x, y, width, height }]
|
Roboflow hosted model

Normalize the response in the route handler, so the front end never depends on Roboflow's raw format.

Folder structure
/
├── CLAUDE.md
├── README.md
├── .env.local # NOT committed
├── .env.example # committed, no real keys
├── app/
│ ├── layout.tsx
│ ├── page.tsx # home
│ ├── scan/page.tsx # camera + detection
│ ├── history/page.tsx
│ ├── library/page.tsx
│ └── api/detect/route.ts
├── components/
│ ├── CameraScanner.tsx # "use client"
│ ├── DetectionOverlay.tsx
│ ├── ResultCard.tsx
│ └── ComponentCard.tsx
├── lib/
│ ├── componentInfo.ts # label -> info lookup + alias map
│ ├── roboflow.ts # server-only helper
│ └── history.ts # localStorage helpers (try/catch)
├── data/
│ └── components.json # component details
└── public/
└── symbols/ # simple SVG circuit symbols
Component data schema (data/components.json)

Every entry:

json
{
"id": "resistor",
"name": "Resistor",
"aliases": ["resistor", "Resistor", "resistance"],
"category": "Passive",
"function": "Limits current flow in a circuit.",
"symbol": "/symbols/resistor.svg",
"unit": "Ohm (Ω)",
"commonUses": ["Current limiting", "Voltage dividers", "Pull-up/pull-down"],
"identify": "Cylindrical body with colour bands (through-hole).",
"notes": "Value comes from colour bands or a multimeter, not from the camera."
}
Model labels vary (case, spelling, duplicates like "Resistor"/"resistor"/"Ressistor"). lib/componentInfo.ts must map them through aliases to one canonical id.
Unknown label -> show a friendly "Detected: <label>, no details yet" card. Never crash.
Write the component facts accurately. No invented specs. If unsure, keep it general.
Coding rules
TypeScript strict. No any unless commented why.
Camera and canvas code is client-only: "use client", and load the scanner with next/dynamic and ssr: false if hydration issues appear.
Camera:
navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
<video playsInline muted autoPlay> (required for iPhone Safari)
Stop all tracks on unmount.
Handle permission denied, no camera, and insecure context with clear messages and the upload fallback.
Throttle detection: one request in flight at a time, about 1 request per second. Skip a frame if the previous request hasn't returned.
Downscale frames before sending (about 640px wide, JPEG quality ~0.7) to keep requests fast and under the free-tier limits.
localStorage access always in try/catch (it can throw or come back empty).
API route: reject non-image or oversized bodies, return clear JSON errors, and never log or return the API key.
Confidence threshold is a constant (start at 0.5) and easy to tune.
Mobile-first UI: big tap targets, readable in sunlight, works at ~375px wide. Dark-friendly.
Keep dependencies minimal. Ask before adding any new package.
Keep files small and readable. This is a student project that gets explained in a viva, so prefer clear code over clever code.
Commands
npm install
npm run dev # http://localhost:3000 (camera works on localhost)
npm run build
npm run lint

Testing on a real phone over the local network needs HTTPS. Use a Vercel preview deploy, or next dev --experimental-https.

Working agreement (how you should work with me)
Work in phases and stop for my confirmation at the end of each one. Summarize what you did and what's next in 3-5 lines, then wait for my go-ahead.
Be direct. If something I ask is a bad idea, say so and give the alternative.
Don't pad with filler content. Component descriptions, README text and comments must be real and accurate.
Run npm run lint and npm run build before declaring a phase done.
Never commit .env.local or any API key. If a key is ever exposed, tell me to rotate it.
Phases

Phase 0 — Setup: create the Next.js + TS + Tailwind project, .env.example, .gitignore check, folder structure, empty pages with navigation.

Phase 1 — Pick the model: I test the candidate models in the browser with my own phone photos. Then you wire lib/roboflow.ts and /api/detect to the chosen one and prove it with a test image via curl or a tiny test page. Show me the normalized JSON.

Phase 2 — Camera + overlay: CameraScanner, frame capture and throttling, boxes and labels drawn on the video, upload fallback, error states.

Phase 3 — Component info: components.json, alias mapping, ResultCard, symbols, library page.

Phase 4 — History + polish: localStorage history, empty states, loading states, footer limitations note, favicon and meta tags.

Phase 5 — Deploy + docs: Vercel deploy with env vars set, test on my phone, README (what it is, how it works, architecture diagram, model credit and licence, limitations, setup steps), and a short list of viva questions with answers.

Definition of done (v1)
Opens on a phone over HTTPS, the rear camera starts, and detections show within about 2 seconds.
At least 6 component types are recognized and shown with correct details.
Upload fallback works when the camera is blocked.
History persists across reloads.
No API key in client bundles or git history.
npm run build passes with no lint errors.
README explains the whole system and credits the model and dataset.
Later ideas (not now)

Resistor colour-band reader, Tesseract.js for IC part numbers, PWA/offline, voice output, datasheet links, more component classes.
