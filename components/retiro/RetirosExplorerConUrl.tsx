"use client";

import { useSearchParams } from "next/navigation";
import { filtrosDesdeUrl, RetirosExplorer, type RetiroItem } from "./RetirosExplorer";

/** The explorer starting from the filters in the URL. Render inside <Suspense>. */
export function RetirosExplorerConUrl({ items }: { items: RetiroItem[] }) {
  const params = useSearchParams();
  return <RetirosExplorer items={items} inicial={filtrosDesdeUrl(params)} />;
}
