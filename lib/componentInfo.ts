import rawComponents from "@/data/components.json";

export type ComponentInfo = {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  function: string;
  symbol: string;
  unit?: string;
  commonUses: string[];
  identify: string;
  notes: string;
};

const components = rawComponents as ComponentInfo[];

// Alias map: normalized label (lowercase + trimmed) → component id
const aliasMap = new Map<string, string>();
for (const c of components) {
  for (const alias of c.aliases) {
    aliasMap.set(alias.toLowerCase().trim(), c.id);
  }
}

const byId = new Map<string, ComponentInfo>(components.map((c) => [c.id, c]));

export function getComponentByLabel(label: string): ComponentInfo | null {
  const id = aliasMap.get(label.toLowerCase().trim());
  if (!id) return null;
  return byId.get(id) ?? null;
}

export function getAllComponents(): ComponentInfo[] {
  return components;
}
