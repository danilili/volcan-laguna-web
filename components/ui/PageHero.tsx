import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  title: string;
  eyebrow?: string;
  lede?: string;
  image?: { src: string; alt: string };
  children?: ReactNode;
  /** "tall" for landing-like pages, "short" for text pages, "low" for the booking steps (the content is what matters). */
  size?: "tall" | "short" | "low";
  className?: string;
};

/** Page hero: dark lagoon background, optional photo, title + lede. Sits under the fixed header. */
export function PageHero({ title, eyebrow, lede, image, children, size = "short", className }: Props) {
  return (
    <section
      className={cn(
        "relative flex flex-col justify-end bg-laguna-900 text-crema-50",
        size === "tall" ? "min-h-[70svh]" : size === "short" ? "min-h-[46svh]" : null,
        className,
      )}
    >
      {image ? (
        <>
          <Image src={image.src} alt={image.alt} fill sizes="100vw" preload quality={78} className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-laguna-950/60 via-laguna-950/20 to-laguna-950/80" />
        </>
      ) : null}
      <div className={cn("relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8", size === "low" ? "pt-20 pb-4 sm:pt-28 sm:pb-8" : "pt-28 pb-8 sm:pb-12")}>
        {eyebrow ? <p className={cn("mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-500", size === "low" && "hidden sm:block")}>{eyebrow}</p> : null}
        <h1 className={cn("max-w-3xl text-crema-50", size === "low" ? "text-h2" : "text-h1")}>{title}</h1>
        {lede ? <p className={cn("max-w-xl text-crema-50/85", size === "low" ? "mt-1 text-sm sm:mt-2 sm:text-base" : "mt-3 text-lede")}>{lede}</p> : null}
        {children ? <div className={size === "low" ? "mt-3 empty:hidden sm:mt-4" : "mt-6"}>{children}</div> : null}
      </div>
    </section>
  );
}
