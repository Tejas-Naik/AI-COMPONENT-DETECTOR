import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative flex flex-col items-center justify-center min-h-[85vh] px-6 text-center overflow-hidden">
        {/* Gradient blob */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99,102,241,0.3), transparent)",
          }}
          aria-hidden="true"
        />

        {/* Badge */}
        <div className="animate-fade-up relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 mb-6">
            Powered by Claude AI ✦
          </span>
        </div>

        {/* Headline */}
        <h1 className="animate-fade-up-delay-1 relative z-10 text-4xl sm:text-5xl font-bold tracking-tight text-white max-w-2xl leading-tight">
          Identify Any Electronic Component{" "}
          <span className="text-indigo-400">Instantly</span>
        </h1>

        {/* Subtitle */}
        <p className="animate-fade-up-delay-2 relative z-10 mt-5 text-base text-zinc-400 max-w-md leading-relaxed">
          Point your camera at any resistor, capacitor, transistor, IC, relay,
          or 150+ ECE components — Claude AI returns detailed specs,
          descriptions, and use cases in seconds.
        </p>

        {/* CTA row */}
        <div className="animate-fade-up-delay-3 relative z-10 mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/scan"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-all"
          >
            Start Scanning
            <ArrowRightIcon />
          </Link>
          <Link
            href="/library"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/20 text-zinc-200 font-medium rounded-xl transition-all"
          >
            View Library
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 pb-16 max-w-3xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FeatureCard
            icon="🔍"
            title="AI-Powered Vision"
            description="Claude Haiku identifies components from any angle, even partially obscured or soldered on a PCB."
          />
          <FeatureCard
            icon="📋"
            title="Detailed Specs"
            description="Get resistance values, voltage ratings, pinouts, common part numbers, and handling notes."
          />
          <FeatureCard
            icon="📡"
            title="ECE Coverage"
            description="Passive, active, ICs, RF modules, sensors, relays, connectors, and beyond."
          />
        </div>

        {/* How it works */}
        <div className="mt-10">
          <h2 className="text-xl font-bold text-center mb-6">How it works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StepCard
              number="1"
              title="Point &amp; Capture"
              description="Open the scan page, point your camera at a component and press capture."
            />
            <StepCard
              number="2"
              title="Claude Analyzes"
              description="Your image is sent to Claude AI which identifies the component type and reads its characteristics."
            />
            <StepCard
              number="3"
              title="Get Results"
              description="See the full name, specs, common uses, and identification tips instantly."
            />
          </div>
        </div>

        {/* Supported components row */}
        <div className="mt-10 text-center">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">
            Recognizes
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              "Resistors",
              "Capacitors",
              "Inductors",
              "LEDs",
              "Diodes",
              "Transistors",
              "MOSFETs",
              "Op-Amps",
              "555 Timers",
              "Relays",
              "Crystals",
              "LDRs",
              "Thermistors",
              "Buzzers",
              "Voltage Regulators",
              "+ more",
            ].map((name) => (
              <span
                key={name}
                className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-400"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 flex flex-col gap-3">
      <span className="text-2xl" aria-hidden="true">
        {icon}
      </span>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="text-xs text-zinc-400 leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5 flex flex-col gap-2">
      <span className="text-lg font-bold text-indigo-400">{number}</span>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="text-xs text-zinc-400 leading-relaxed">{description}</p>
    </div>
  );
}

function ArrowRightIcon() {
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
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}
