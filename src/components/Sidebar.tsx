"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Menu items are added here as each part of the app is built.
const items = [{ href: "/", label: "המתאמנים שלי" }];

/**
 * The menu: a button in the top bar that opens a small list over the page,
 * so the page keeps the whole width. Closes on a choice, a tap outside or Escape.
 */
export function Sidebar({ isAdmin, requests }: { isAdmin: boolean; requests: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const shown = isAdmin
    ? [...items, { href: "/users", label: requests > 0 ? `משתמשים (${requests})` : "משתמשים" }]
    : items;

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label="תפריט"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-blue-500"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        {requests > 0 && isAdmin && <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-red-400" aria-hidden />}
      </button>
      {open && (
        <nav className="absolute start-0 top-full z-50 mt-1 flex w-48 flex-col gap-0.5 rounded-lg border border-gray-200 bg-white p-1.5 text-sm shadow-lg">
          {shown.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`rounded-md px-3 py-2 transition-colors ${
                isActive(item.href) ? "bg-blue-50 font-semibold text-blue-700" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
