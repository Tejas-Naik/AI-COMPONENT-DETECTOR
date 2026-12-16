"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

type LibraryComponent = {
  id: string;
  name: string;
  category: string;
  description: string;
  specs: string;
  uses: string[];
  identify: string;
};

const LIBRARY: LibraryComponent[] = [
  // ── Passive ──────────────────────────────────────────────────────────────
  {
    id: "resistor",
    name: "Resistor",
    category: "Passive",
    description:
      "Opposes the flow of electric current, converting electrical energy to heat. Obeys Ohm's Law: V = IR.",
    specs: "1 Ω – 10 MΩ, 1/8 W – 2 W typical",
    uses: ["Current limiting", "Voltage dividers", "Pull-up/pull-down", "Biasing transistors"],
    identify: "Through-hole: cylindrical with colour bands. SMD: rectangular chip with 3–4 digit code.",
  },
  {
    id: "ceramic-capacitor",
    name: "Ceramic Capacitor",
    category: "Passive",
    description:
      "Stores and releases electrical energy using a ceramic dielectric. Non-polarized — works in either orientation.",
    specs: "1 pF – 100 µF, up to 100 V",
    uses: ["Decoupling / bypass", "RC timing circuits", "AC coupling", "High-frequency filtering"],
    identify: "Small disc or rectangular chip, usually yellow/beige. No polarity marking.",
  },
  {
    id: "electrolytic-capacitor",
    name: "Electrolytic Capacitor",
    category: "Passive",
    description:
      "Stores large amounts of electrical energy using an electrolyte dielectric. Polarized — polarity must be observed.",
    specs: "1 µF – 10 000 µF, 6.3 V – 450 V",
    uses: ["Power supply filtering", "Energy storage", "Audio coupling", "Timer circuits"],
    identify: "Cylindrical aluminium can. Stripe on body marks negative (−) lead.",
  },
  {
    id: "tantalum-capacitor",
    name: "Tantalum Capacitor",
    category: "Passive",
    description:
      "Electrolytic capacitor using tantalum metal for the anode. High capacitance in a small package, polarized.",
    specs: "0.1 µF – 1 000 µF, 6.3 V – 50 V",
    uses: ["Decoupling in portable devices", "Medical electronics", "Military/aerospace"],
    identify: "Teardrop-shaped SMD or axial through-hole, often yellow/orange with a + mark.",
  },
  {
    id: "inductor",
    name: "Inductor",
    category: "Passive",
    description:
      "Stores energy in a magnetic field when current flows. Resists changes in current.",
    specs: "1 nH – 100 mH, varies by core material",
    uses: ["Power supply filtering (chokes)", "RF tuning circuits", "Energy storage in SMPS", "EMI suppression"],
    identify: "Coil of wire, often on a toroidal or rod core. Colour-coded or marked like resistors.",
  },
  {
    id: "crystal",
    name: "Crystal (Quartz)",
    category: "Passive",
    description:
      "Uses the piezoelectric properties of quartz to produce a highly stable oscillation frequency.",
    specs: "32.768 kHz – 300 MHz, ±20–50 ppm accuracy",
    uses: ["Microcontroller clock source", "RTC (real-time clock)", "RF carrier generation", "USB timing"],
    identify: "Small metallic can (HC-49 or SMD package) with two leads. Frequency often printed on body.",
  },
  {
    id: "fuse",
    name: "Fuse",
    category: "Passive",
    description:
      "A sacrificial protection device that melts when current exceeds its rated value, breaking the circuit.",
    specs: "100 mA – 30 A, 32 V – 500 V",
    uses: ["Overcurrent protection", "Short circuit protection", "PCB trace fuses"],
    identify: "Glass or ceramic cylinder with metal caps; value and voltage printed on body.",
  },

  // ── Semiconductor ─────────────────────────────────────────────────────────
  {
    id: "diode",
    name: "Diode (Rectifier)",
    category: "Semiconductor",
    description:
      "Allows current to flow in one direction only (anode to cathode). Acts as a one-way valve for electric current.",
    specs: "0.7 V forward drop (silicon), 1 A – 3 A typical",
    uses: ["AC to DC rectification", "Reverse-polarity protection", "Freewheeling across relays/motors"],
    identify: "Cylindrical body with a band at the cathode (−) end. Common: 1N4007.",
  },
  {
    id: "zener-diode",
    name: "Zener Diode",
    category: "Semiconductor",
    description:
      "A diode designed to operate in the reverse-breakdown region to maintain a constant voltage.",
    specs: "2.4 V – 200 V breakdown, 0.5 W – 5 W",
    uses: ["Voltage reference / clamping", "Overvoltage protection", "Voltage regulation"],
    identify: "Looks like a standard diode; Zener voltage printed on body (e.g. 5V1 = 5.1 V).",
  },
  {
    id: "schottky-diode",
    name: "Schottky Diode",
    category: "Semiconductor",
    description:
      "A metal-semiconductor junction diode with a very low forward voltage drop and fast switching.",
    specs: "0.2–0.4 V forward drop, up to 100 V",
    uses: ["High-frequency rectification", "Power supply output diodes", "Battery protection circuits"],
    identify: "Similar appearance to signal diode; common parts: 1N5819, BAT85.",
  },
  {
    id: "led",
    name: "LED",
    category: "Semiconductor",
    description:
      "A diode that emits light when forward-biased via electroluminescence. Wavelength depends on semiconductor material.",
    specs: "1.8–3.3 V forward voltage, 10–20 mA forward current",
    uses: ["Indicator lights", "Displays and backlighting", "General lighting", "Optocouplers"],
    identify: "Clear or coloured dome. Longer lead is anode (+); flat edge on base is cathode (−).",
  },
  {
    id: "phototransistor",
    name: "Phototransistor",
    category: "Semiconductor",
    description:
      "A transistor whose base current is controlled by light. Acts as a light-to-current converter.",
    specs: "Collector current proportional to incident light intensity",
    uses: ["Optocoupler output", "Line follower sensors", "Light detection", "IR receivers"],
    identify: "Looks like an LED; clear or black dome. No base lead exposed (2-lead version).",
  },
  {
    id: "npn-transistor",
    name: "NPN Transistor",
    category: "Semiconductor",
    description:
      "A BJT where a small current into the base controls a much larger collector-to-emitter current.",
    specs: "hFE 100–300, V_CE up to 40 V, I_C up to 600 mA (small signal)",
    uses: ["Switching loads from microcontrollers", "Audio amplification", "Oscillator circuits"],
    identify: "TO-92 D-shaped flat face. Lead order varies — always check the datasheet. Common: BC547, 2N2222.",
  },
  {
    id: "pnp-transistor",
    name: "PNP Transistor",
    category: "Semiconductor",
    description:
      "A BJT complementary to NPN — current out of the base controls collector-to-emitter current (high-side switching).",
    specs: "hFE 100–300, V_EC up to 40 V",
    uses: ["High-side switching", "Complementary push-pull amplifiers", "Current sources"],
    identify: "TO-92 D-shaped flat face, same appearance as NPN — part number distinguishes the type. Common: BC557.",
  },
  {
    id: "n-channel-mosfet",
    name: "N-Channel MOSFET",
    category: "Semiconductor",
    description:
      "A voltage-controlled transistor. Gate voltage relative to source turns on the drain-to-source channel.",
    specs: "V_GS(th) 1–4 V, V_DS up to 60 V, I_D up to 20 A (power) or 200 mA (small signal)",
    uses: ["High-current load switching", "Motor drivers", "Power converters (SMPS)", "Half-H bridges"],
    identify: "TO-92 (small signal) or TO-220 (power). Three leads: Gate, Drain, Source. Common: 2N7000, IRF540.",
  },
  {
    id: "p-channel-mosfet",
    name: "P-Channel MOSFET",
    category: "Semiconductor",
    description:
      "Complementary MOSFET. Turns on when gate voltage is sufficiently below source (high-side switch).",
    specs: "V_GS(th) −1 to −4 V, V_DS up to −60 V",
    uses: ["High-side switching", "H-bridge top switches", "Battery protection circuits"],
    identify: "Same packages as N-channel; part number identifies polarity. Common: IRF9540.",
  },

  // ── ICs ───────────────────────────────────────────────────────────────────
  {
    id: "op-amp",
    name: "Op-Amp (741 / LM358)",
    category: "IC",
    description:
      "A high-gain differential amplifier. With feedback, it performs amplification, comparison, filtering, and math.",
    specs: "±3 V – ±18 V supply, GBP ~1 MHz (741), 8-pin DIP",
    uses: ["Voltage amplification", "Comparators", "Active filters", "Signal conditioning"],
    identify: "8-pin DIP IC. Notch or dot at pin 1. Common: LM741, LM358, LM324 (quad).",
  },
  {
    id: "555-timer",
    name: "555 Timer",
    category: "IC",
    description:
      "Versatile timer IC capable of astable (oscillator), monostable (one-shot), and bistable operation.",
    specs: "4.5–16 V supply, up to 200 mA output, 100 µs – hours timing range",
    uses: ["PWM signal generation", "LED flashers", "Tone generators", "Delay/timer circuits"],
    identify: "8-pin DIP IC, usually black. Notch/dot marks pin 1. Part number: LM555, NE555.",
  },
  {
    id: "voltage-regulator-7805",
    name: "Voltage Regulator (78xx)",
    category: "IC",
    description:
      "Linear voltage regulator providing a fixed output voltage regardless of input variations (within limits).",
    specs: "7805: 5 V output, 7–35 V input, 1 A max, TO-220 package",
    uses: ["Regulated 5 V / 12 V supply", "Microcontroller power", "Sensor power rails"],
    identify: "TO-220 (tab with mounting hole) or TO-92. Number printed on body: 7805 = 5 V, 7812 = 12 V.",
  },
  {
    id: "logic-gate",
    name: "Logic Gate IC",
    category: "IC",
    description:
      "Implements fundamental Boolean logic (AND, OR, NOT, NAND, NOR, XOR) in a 14-pin DIP package.",
    specs: "5 V (74xx TTL) or 3–15 V (CD4xxx CMOS), nanosecond switching",
    uses: ["Digital logic design", "Combinational circuits", "Interfacing microcontrollers", "Prototyping"],
    identify: "14-pin DIP IC. Part number on top: 7400 (NAND), 7408 (AND), 7404 (NOT), 7432 (OR).",
  },
  {
    id: "flip-flop",
    name: "Flip-Flop IC (74xx74)",
    category: "IC",
    description:
      "A bistable latch storing one bit. Synchronous D-type flip-flops are common building blocks of memory and counters.",
    specs: "5 V supply (TTL), rising-edge triggered, 14-pin DIP",
    uses: ["Frequency division", "Shift registers", "Counters", "State machines"],
    identify: "14-pin DIP IC. 74HC74 contains two D flip-flops.",
  },
  {
    id: "shift-register",
    name: "Shift Register (74HC595)",
    category: "IC",
    description:
      "Converts serial SPI data to 8 parallel outputs. Used to expand microcontroller I/O.",
    specs: "5 V supply, 70 MHz max clock, 16-pin DIP or SOIC",
    uses: ["LED matrix control", "I/O expansion", "Serial to parallel conversion"],
    identify: "16-pin DIP or SOIC. Part 74HC595 or 74HC165 (parallel-in, serial-out).",
  },

  // ── Electromechanical ─────────────────────────────────────────────────────
  {
    id: "relay",
    name: "Relay",
    category: "Electromechanical",
    description:
      "An electrically-controlled switch. A low-power coil drives a magnetic armature to open or close high-current contacts.",
    specs: "Coil: 5 V or 12 V; contacts: up to 10 A at 250 VAC",
    uses: ["Mains switching from microcontrollers", "Motor control", "Fail-safe circuits"],
    identify: "Rectangular plastic body with 4–5 pins. Coil voltage printed on top. Often with a flyback diode.",
  },
  {
    id: "active-buzzer",
    name: "Buzzer (Active)",
    category: "Electromechanical",
    description:
      "Contains an internal oscillator; produces a fixed tone when DC voltage is applied.",
    specs: "3–12 V DC, 85–100 dB, 2–4 kHz fixed tone",
    uses: ["Alarms and alerts", "Piezo beeper in appliances", "Microcontroller feedback"],
    identify: "Round disc (~12–15 mm), + marking on positive lead. Covered hole on top. No frequency marking needed.",
  },
  {
    id: "passive-buzzer",
    name: "Buzzer (Passive)",
    category: "Electromechanical",
    description:
      "A piezoelectric element driven by an external oscillating signal. Frequency of sound equals driver frequency.",
    specs: "1–8 V AC/PWM, 85–100 dB",
    uses: ["Melody generation", "Variable-tone alarms", "Musical notes from microcontroller PWM"],
    identify: "Same appearance as active buzzer but no frequency label; needs PWM input.",
  },
  {
    id: "push-button",
    name: "Push Button (Tactile Switch)",
    category: "Electromechanical",
    description:
      "A momentary switch that closes a circuit only while pressed. Four leads — internally shorted in pairs.",
    specs: "50 mA, 12 V max (typical)",
    uses: ["User input", "Reset circuits", "Debounced digital input"],
    identify: "Small square body, 4 leads, two leads shorted per side. Usually black plastic cap.",
  },
  {
    id: "dc-motor",
    name: "DC Motor (Small)",
    category: "Electromechanical",
    description:
      "Converts DC electrical energy to mechanical rotation. Speed is proportional to voltage; direction controlled by polarity.",
    specs: "3–12 V, 50–300 mA, 3000–15000 RPM no-load",
    uses: ["Fans and propellers", "Robotics actuators", "Tape mechanisms", "Pumps"],
    identify: "Cylindrical metal can with 2 leads. May have gearbox attached.",
  },
  {
    id: "transformer",
    name: "Transformer",
    category: "Electromechanical",
    description:
      "Transfers AC power between circuits via inductive coupling, stepping voltage up or down per turns ratio.",
    specs: "Primary/secondary winding ratio determines voltage conversion; rated in VA",
    uses: ["Mains power supplies", "Isolation", "Impedance matching", "Gate drive transformers"],
    identify: "Iron or ferrite core with two or more coils. Usually rectangular; pins or leads.",
  },

  // ── Sensors ───────────────────────────────────────────────────────────────
  {
    id: "ldr",
    name: "LDR (Light Dependent Resistor)",
    category: "Sensor",
    description:
      "A photoconductor whose resistance decreases as light intensity increases.",
    specs: "Dark: ~1 MΩ; bright light: ~100 Ω; response time ~100 ms",
    uses: ["Light level sensing", "Automatic nightlights", "Brightness control", "Line following robots"],
    identify: "Round disc with a zigzag pattern on the face. 2 leads (non-polarized).",
  },
  {
    id: "ntc-thermistor",
    name: "Thermistor (NTC)",
    category: "Sensor",
    description:
      "A resistor whose resistance decreases non-linearly as temperature increases (Negative Temperature Coefficient).",
    specs: "10 kΩ at 25 °C typical, B-constant ~3950 K",
    uses: ["Temperature sensing", "Thermal protection circuits", "Inrush current limiting"],
    identify: "Small disc or bead, often black. 2 leads, non-polarized. Usually labelled NTC or 103 (10 kΩ).",
  },
  {
    id: "hall-effect-sensor",
    name: "Hall Effect Sensor",
    category: "Sensor",
    description:
      "Detects magnetic fields and outputs a voltage proportional to field strength (or digital output for latching types).",
    specs: "3–24 V supply, digital (A3144) or analog output",
    uses: ["Brushless motor speed sensing", "Current sensing", "Proximity detection", "Position encoding"],
    identify: "TO-92 package (3 leads). Part A3144 or SS49E printed on flat face.",
  },
  {
    id: "ir-sensor",
    name: "IR Sensor Module",
    category: "Sensor",
    description:
      "Pairs an IR LED with a photodiode/phototransistor to detect reflected infrared light.",
    specs: "5 V supply, detection range 2–30 cm typical, digital or analog output",
    uses: ["Line following", "Obstacle detection", "Object counting", "Edge detection"],
    identify: "PCB module with two domes (IR LED + photodiode) and 3-pin header (VCC, GND, OUT).",
  },
  {
    id: "pir-sensor",
    name: "PIR Sensor",
    category: "Sensor",
    description:
      "Detects changes in infrared radiation from moving warm bodies (humans, animals) using a pyroelectric element.",
    specs: "5–12 V supply, detection range 3–7 m, 100–110° field of view",
    uses: ["Motion-activated lights", "Security alarms", "Occupancy sensing"],
    identify: "White dome on a small PCB with 3 pins. Adjustable sensitivity and delay trimmers.",
  },

  // ── RF & Communications ────────────────────────────────────────────────────
  {
    id: "rf-module",
    name: "RF Module (433 MHz / NRF24L01)",
    category: "RF",
    description:
      "Wireless transceiver module for short-range radio communication at licensed or ISM-band frequencies.",
    specs: "433 MHz ASK: 1–250 m; NRF24L01: 2.4 GHz, up to 100 m, 2 Mbps",
    uses: ["Wireless sensor nodes", "Remote controls", "IoT data links", "RC receivers"],
    identify: "Small PCB with on-board antenna trace or external whip antenna, SPI or serial interface pins.",
  },
  {
    id: "bnc-connector",
    name: "BNC Connector",
    category: "RF",
    description:
      "A bayonet-lock coaxial connector for RF signals up to ~4 GHz. Common in test equipment and video.",
    specs: "50 Ω or 75 Ω impedance, up to 4 GHz",
    uses: ["Oscilloscope probes", "RF signal routing", "Video signal connections", "Ethernet (10BASE2)"],
    identify: "Circular connector with two bayonet lugs that twist-lock. Centre pin + outer shield.",
  },

  // ── Connectors ────────────────────────────────────────────────────────────
  {
    id: "pin-header",
    name: "Pin Header (Jumper / Berg Strip)",
    category: "Connector",
    description:
      "A row of 2.54 mm pitch pins used to interface PCBs with wires, jumpers, or daughter boards.",
    specs: "2.54 mm pitch, 1–40 pins, gold or tin plating",
    uses: ["PCB-to-wire connections", "Arduino / breadboard shields", "JTAG/ISP programming headers"],
    identify: "Single or double row of metal pins, usually black or white plastic base.",
  },
  {
    id: "usb-connector",
    name: "USB Connector",
    category: "Connector",
    description:
      "Standard connector for data transfer and power delivery between devices and hosts.",
    specs: "5 V / 0.5 A (USB 2.0) to 5–20 V / up to 5 A (USB-C PD)",
    uses: ["Device programming (UART bridge)", "Power supply to microcontrollers", "Data logging"],
    identify: "Type-A (rectangular), Type-B (square), Micro-B, Mini-B, or USB-C (oval). 4 or 24 contacts.",
  },
];

const CATEGORIES = [
  "All",
  "Passive",
  "Semiconductor",
  "IC",
  "Electromechanical",
  "Sensor",
  "RF",
  "Connector",
];

export default function LibraryPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return LIBRARY.filter((c) => {
      const matchesCategory =
        selectedCategory === "All" || c.category === selectedCategory;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  // Group by category
  const grouped = useMemo(() => {
    const map = new Map<string, LibraryComponent[]>();
    for (const c of filtered) {
      const list = map.get(c.category) ?? [];
      list.push(c);
      map.set(c.category, list);
    }
    return map;
  }, [filtered]);

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Component Library</h1>
        <p className="text-sm text-zinc-400 mt-1">
          {LIBRARY.length} ECE components — point your camera at any of these.
        </p>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <SearchIcon />
        <input
          type="search"
          placeholder="Search components..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-white/10 rounded-xl text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              selectedCategory === cat
                ? "bg-indigo-600 border-indigo-600 text-white"
                : "bg-transparent border-white/10 text-zinc-400 hover:border-white/30 hover:text-zinc-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results count */}
      {search && (
        <p className="text-xs text-zinc-500 mb-4">
          {filtered.length} result{filtered.length !== 1 ? "s" : ""} for &quot;{search}&quot;
        </p>
      )}

      {/* Grouped results */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-zinc-500">
          <p className="text-lg mb-2">No components found</p>
          <button
            onClick={() => { setSearch(""); setSelectedCategory("All"); }}
            className="text-sm text-indigo-400 hover:text-indigo-300"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {Array.from(grouped.entries()).map(([category, components]) => (
            <div key={category}>
              <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3 sticky top-14 bg-zinc-950 py-1">
                {category}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {components.map((c) => (
                  <LibraryCard key={c.id} component={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-zinc-600 text-center mt-10">
        AI identification powered by Claude Haiku ·{" "}
        <Link
          href="/scan"
          className="text-zinc-500 hover:text-zinc-300 underline underline-offset-2 transition-colors"
        >
          Start scanning
        </Link>
      </p>
    </div>
  );
}

function LibraryCard({ component }: { component: LibraryComponent }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-zinc-900 border border-white/10 rounded-xl overflow-hidden hover:border-white/20 transition-colors">
      <button
        onClick={() => setExpanded((p) => !p)}
        className="w-full text-left p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">{component.name}</h3>
            <span className="text-xs text-zinc-500">{component.category}</span>
          </div>
          <ChevronIcon expanded={expanded} />
        </div>
        <p className="text-xs text-zinc-400 mt-2 leading-relaxed line-clamp-2">
          {component.description}
        </p>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-white/5 pt-3 space-y-3">
          <div>
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">
              Typical specs
            </p>
            <p className="text-xs text-zinc-300">{component.specs}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1.5">
              Common uses
            </p>
            <ul className="space-y-1">
              {component.uses.map((use) => (
                <li key={use} className="text-xs text-zinc-400 flex gap-1.5">
                  <span className="text-indigo-400 shrink-0">·</span>
                  {use}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">
              How to identify
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">{component.identify}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`text-zinc-500 shrink-0 mt-0.5 transition-transform ${expanded ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function SearchIcon() {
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
      className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
