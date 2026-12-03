"use client";

import { useState } from "react";
import { PaywallModal } from "@/components/shared/paywall-modal";

export function AopFichePremiumButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      <PaywallModal open={open} onOpenChange={setOpen} />
    </>
  );
}
