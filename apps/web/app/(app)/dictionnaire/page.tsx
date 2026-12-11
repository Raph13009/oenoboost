import { DictionaryBrowser } from "@/features/dictionnaire/components/dictionary-browser";
import { getPublishedDictionaryTerms } from "@/features/dictionnaire/queries/dictionary.queries";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getCurrentUser } from "@/lib/auth/session";
import { getServerLocale } from "@/lib/i18n/server";

export async function generateMetadata() {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  return {
    title: `${dict.dictionnaire.pageTitle} — OenoBoost`,
    description: dict.dictionnaire.pageIntro,
  };
}

export default async function DictionnairePage() {
  const locale = await getServerLocale();
  const dict = await getDictionary(locale);
  const user = await getCurrentUser();
  const terms = await getPublishedDictionaryTerms();
  const userPlan = user?.plan === "premium" ? "premium" : "free";

  return (
    <DictionaryBrowser
      terms={terms}
      locale={locale}
      labels={dict.dictionnaire}
      userPlan={userPlan}
    />
  );
}
