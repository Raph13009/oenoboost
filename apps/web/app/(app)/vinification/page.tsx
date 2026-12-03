import { VinificationHub } from "@/features/vinification/components/vinification-hub";
import {
  getHubVinificationTypes,
  getVinificationStepCount,
} from "@/features/vinification/queries/vinification.queries";
import { isVinificationAvailable } from "@/features/vinification/utils";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/server";

export const metadata = {
  title: "Vinification — OenoBoost",
};

export default async function VinificationPage() {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const types = await getHubVinificationTypes();

  const stepCountsEntries = await Promise.all(
    types.filter(isVinificationAvailable).map(async (type) => {
      const count = await getVinificationStepCount(type.id);
      return [type.id, count] as const;
    }),
  );
  const stepCounts = Object.fromEntries(stepCountsEntries);

  return (
    <VinificationHub
      types={types}
      locale={locale}
      stepCounts={stepCounts}
      labels={{
        eyebrow: dict.vinification.hubEyebrow,
        title: dict.vinification.hubTitle,
        intro: dict.vinification.hubIntro,
        kicker: dict.vinification.hubKicker,
        discoverSteps: dict.vinification.discoverSteps,
        comingSoon: dict.vinification.comingSoon,
        stepsToExplore: dict.vinification.stepsToExplore,
        processTitle: dict.vinification.processTitle,
        process1Title: dict.vinification.process1Title,
        process1Body: dict.vinification.process1Body,
        process2Title: dict.vinification.process2Title,
        process2Body: dict.vinification.process2Body,
        process3Title: dict.vinification.process3Title,
        process3Body: dict.vinification.process3Body,
      }}
    />
  );
}
