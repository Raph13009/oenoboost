"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useState } from "react";

import { MobileMenu } from "./mobile-menu";
import type { CurrentUser } from "@/lib/auth/session";

const LEGAL_PATHS = new Set([
  "/mentions-legales",
  "/cgv",
  "/confidentialite",
]);

export function HeaderClient({ user }: { user: CurrentUser | null }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Legal pages ship their own branded chrome (home CTA + doc tabs).
  if (pathname && LEGAL_PATHS.has(pathname)) {
    return null;
  }

  return (
    <>
      <header data-app-header className="sticky top-0 z-50 shrink-0 border-b border-border bg-cream/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-6 md:px-12">
          <Link
            href="/"
            className="flex items-center gap-2 font-heading text-xl tracking-wide text-wine"
          >
            <Image
              src="/logo.png"
              alt="OenoBoost logo"
              width={28}
              height={28}
              className="h-7 w-7 rounded-sm object-contain"
              priority
            />
            OenoBoost
          </Link>

          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-accent"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} user={user} />
    </>
  );
}
