"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides the floating WhatsApp button on /reservar/confirmar, where it covered the form (the form has its own). */
export function HideOnCheckout({ children }: { children: ReactNode }) {
  return /\/reservar\/confirmar\/?$/.test(usePathname()) ? null : children;
}
