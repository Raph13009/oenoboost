import type { Locale } from "@/lib/i18n/config";
import { getContent } from "@/lib/i18n/get-content";
import type { VinificationStep, VinificationType } from "./types";

export const VINIFICATION_PLACEHOLDER_IMAGE = "/images/vinification-placeholder.jpg";

export function getVinificationIllustrationSrc(url: string | null): string {
  if (url && url.trim().length > 0) {
    return url.trim();
  }
  return VINIFICATION_PLACEHOLDER_IMAGE;
}

export type VinificationPhase = {
  key: string;
  label: string;
  stepIndexes: number[];
};

export function isVinificationAvailable(type: VinificationType): boolean {
  return !type.is_coming_soon;
}

export function vinificationDisplayName(type: VinificationType, locale: Locale): string {
  const name = getContent(type, "name", locale);
  return locale === "fr"
    ? name.replace(/^Vin (Rouge|Blanc|Rosé)$/, (_, color: string) => `Vin ${color.toLowerCase()}`)
    : name;
}

export function buildVinificationPhases(
  steps: VinificationStep[],
  locale: Locale,
): VinificationPhase[] {
  const phases: VinificationPhase[] = [];
  const indexByKey = new Map<string, number>();

  steps.forEach((step, index) => {
    const key = (step.phase_key?.trim() || `step-${index + 1}`).toLowerCase();
    const label =
      getContent(step, "phase_label", locale).trim() ||
      key.replace(/_/g, " ");
    const existing = indexByKey.get(key);
    if (existing === undefined) {
      indexByKey.set(key, phases.length);
      phases.push({ key, label, stepIndexes: [index] });
      return;
    }
    phases[existing]!.stepIndexes.push(index);
  });

  return phases;
}

export function formatStepCount(count: number, locale: Locale): string {
  if (locale === "fr") {
    return count <= 1 ? `${count} étape` : `${count} étapes`;
  }
  return count <= 1 ? `${count} step` : `${count} steps`;
}
