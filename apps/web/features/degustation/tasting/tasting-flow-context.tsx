"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  STORAGE_KEY,
  createEmptyTastingDraft,
  type TastingDraft,
} from "@/features/degustation/tasting/tasting-draft";

type Ctx = {
  draft: TastingDraft;
  hydrated: boolean;
  setDraft: React.Dispatch<React.SetStateAction<TastingDraft>>;
  patch: (partial: Partial<TastingDraft>) => void;
  reset: () => void;
};

const TastingFlowContext = createContext<Ctx | null>(null);

function loadDraft(): TastingDraft {
  if (typeof window === "undefined") return createEmptyTastingDraft();
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyTastingDraft();
    const parsed = JSON.parse(raw) as Partial<TastingDraft>;
    const base = createEmptyTastingDraft();
    return {
      ...base,
      ...parsed,
      submissionId: parsed.submissionId || base.submissionId,
      wine_origin: parsed.wine_origin ?? "",
      wine_type: parsed.wine_type ?? null,
      eye_reflets: parsed.eye_reflets ?? null,
      nose_aroma_families: parsed.nose_aroma_families ?? [],
      nose_first_families: parsed.nose_first_families ?? [],
      nose_first_intensity: parsed.nose_first_intensity ?? null,
      nose_plus: parsed.nose_plus ?? null,
      mouth_flavours: parsed.mouth_flavours ?? [],
      mouth_texture: parsed.mouth_texture ?? [],
    };
  } catch {
    return createEmptyTastingDraft();
  }
}

export function TastingFlowProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [draft, setDraft] = useState<TastingDraft>(createEmptyTastingDraft);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setDraft(loadDraft());
      setHydrated(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* ignore quota */
    }
  }, [draft, hydrated]);

  const patch = useCallback((partial: Partial<TastingDraft>) => {
    setDraft((d) => ({ ...d, ...partial }));
  }, []);

  const reset = useCallback(() => {
    const empty = createEmptyTastingDraft();
    setDraft(empty);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ draft, hydrated, setDraft, patch, reset }),
    [draft, hydrated, patch, reset],
  );

  return (
    <TastingFlowContext.Provider value={value}>
      {children}
    </TastingFlowContext.Provider>
  );
}

export function useTastingFlow() {
  const ctx = useContext(TastingFlowContext);
  if (!ctx) {
    throw new Error("useTastingFlow must be used within TastingFlowProvider");
  }
  return ctx;
}

export function ClearCompletedTastingDraft({ sheetId }: { sheetId: string }) {
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      const submissionId = raw ? (JSON.parse(raw) as Partial<TastingDraft>).submissionId : null;
      if (submissionId === sheetId) sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage is optional and cannot prevent viewing a completed tasting.
    }
  }, [sheetId]);

  return null;
}
