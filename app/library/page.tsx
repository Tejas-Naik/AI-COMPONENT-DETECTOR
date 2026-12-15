import Link from "next/link";
import { getAllComponents } from "@/lib/componentInfo";
import ComponentCard from "@/components/ComponentCard";

export default function LibraryPage() {
  const components = getAllComponents();

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Component Library</h1>
        <p className="text-sm text-zinc-400 mt-1">
          {components.length} components the camera can recognise.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {components.map((c) => (
          <ComponentCard key={c.id} component={c} />
        ))}
      </div>

      <p className="text-xs text-zinc-600 text-center mt-8">
        Model: electronics-component-dtuwz v5 · License: Public Domain ·{" "}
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
