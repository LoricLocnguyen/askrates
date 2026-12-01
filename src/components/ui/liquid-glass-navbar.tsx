"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Home, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export type AskratesView = "home" | "how" | "rubric";

const navigationItems: {
  title: string;
  view: AskratesView;
  href: string;
  icon: typeof Home;
}[] = [
  { title: "Trang chủ", view: "home", href: "#home", icon: Home },
  { title: "Cách hoạt động", view: "how", href: "#features", icon: BookOpen },
  { title: "Rubric 4 trục", view: "rubric", href: "#pricing", icon: Target },
];

/**
 * Liquid glass navbar — original implementation.
 * A floating glass pill (backdrop blur + specular edge highlights) with a
 * "droplet" indicator that stretches and settles onto the hovered/active
 * item with a springy overshoot, like a bead of liquid sliding on glass.
 */
export default function LiquidGlassNavbar({
  current = "home",
  onNavigate,
}: {
  current?: AskratesView;
  onNavigate?: (view: AskratesView) => void;
}) {
  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  const [drop, setDrop] = useState<{ left: number; width: number } | null>(null);

  const activeIndex = Math.max(
    0,
    navigationItems.findIndex((i) => i.view === current),
  );
  const targetIndex = hovered ?? activeIndex;

  const measure = useCallback(() => {
    const nav = navRef.current;
    const el = itemRefs.current[targetIndex];
    if (!nav || !el) return;
    const navBox = nav.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    setDrop({ left: box.left - navBox.left, width: box.width });
  }, [targetIndex]);

  useEffect(() => {
    measure();
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => measure()).catch(() => {});
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <nav
      ref={navRef}
      onMouseLeave={() => setHovered(null)}
      aria-label="Điều hướng chính"
      className={cn(
        "relative inline-flex items-center gap-1 rounded-full p-1.5",
        "border border-white/20",
        "bg-[linear-gradient(135deg,rgba(255,255,255,0.16),rgba(255,255,255,0.05)_42%,rgba(255,255,255,0.10))]",
        "[box-shadow:inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-1px_1px_rgba(255,255,255,0.08),0_12px_36px_rgba(0,0,0,0.38)]",
      )}
      style={{
        backdropFilter: "blur(18px) saturate(180%)",
        WebkitBackdropFilter: "blur(18px) saturate(180%)",
      }}
    >
      {/* Liquid droplet indicator */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1.5 bottom-1.5 rounded-full",
          "border border-white/25",
          "bg-[linear-gradient(180deg,rgba(255,255,255,0.30),rgba(165,220,255,0.14)_55%,rgba(255,255,255,0.08))]",
          "[box-shadow:inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-6px_10px_rgba(165,220,255,0.12),0_2px_10px_rgba(0,0,0,0.25)]",
        )}
        style={{
          left: drop ? drop.left : 0,
          width: drop ? drop.width : 0,
          opacity: drop ? 1 : 0,
          transition:
            "left 0.6s cubic-bezier(0.30, 1.35, 0.35, 1), width 0.6s cubic-bezier(0.30, 1.35, 0.35, 1), opacity 0.25s ease",
        }}
      />
      {navigationItems.map((item, i) => {
        const isActive = current === item.view;
        return (
          <a
            key={item.view}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            onMouseEnter={() => setHovered(i)}
            onFocus={() => setHovered(i)}
            onBlur={() => setHovered(null)}
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate(item.view);
              }
            }}
            className={cn(
              "relative z-10 flex min-h-[44px] items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a5dcff]/70 sm:gap-2 sm:px-4 sm:text-sm",
              isActive ? "text-white" : "text-white/60 hover:text-white/90",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" />
            {item.title}
          </a>
        );
      })}
    </nav>
  );
}
