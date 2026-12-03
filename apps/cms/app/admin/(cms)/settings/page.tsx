import { getSupabaseAdmin } from "@/lib/supabase";
import { saveAtlasCopy } from "./atlas-copy-actions";
import { CLIMATE_CATALOG_KEY, getClimateCatalogFields, PAGE_FIELDS, REGION_FIELDS, type AtlasCopy } from "./atlas-copy";

type Region = { slug: string; name_fr: string };

function AtlasCopyForm({
  heading,
  formKey,
  copy,
  regions,
  fields,
}: {
  heading: string;
  formKey: string;
  copy: AtlasCopy;
  regions: Region[];
  fields?: Record<string, string>;
}) {
  const isPage = formKey === "page";
  return (
    <details className="rounded-lg border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer font-medium">{heading}</summary>
      <form action={saveAtlasCopy} className="mt-4 grid gap-3">
        <input type="hidden" name="key" value={formKey} />
        {isPage && (
          <label className="grid max-w-md gap-1 text-sm font-medium">
            Région à découvrir
            <select
              name="featuredRegion"
              defaultValue={copy.featuredRegion ?? ""}
              className="rounded border border-slate-300 p-2"
            >
              <option value="">Valeur par défaut</option>
              {regions.map((region) => (
                <option key={region.slug} value={region.slug}>
                  {region.name_fr}
                </option>
              ))}
            </select>
          </label>
        )}
        {Object.entries(fields ?? (isPage ? PAGE_FIELDS : REGION_FIELDS)).map(
          ([field, label]) => (
            <div key={field} className="grid gap-3 md:grid-cols-2">
              {(["fr", "en"] as const).map((locale) => (
                <label key={locale} className="grid gap-1 text-sm font-medium">
                  {label} ({locale.toUpperCase()})
                  <textarea
                    className="rounded border border-slate-300 p-2 font-normal"
                    name={`${locale}_${field}`}
                    rows={2}
                    maxLength={700}
                    defaultValue={copy[locale]?.[field] ?? ""}
                  />
                </label>
              ))}
            </div>
          ),
        )}
        <button
          type="submit"
          className="justify-self-start rounded bg-slate-900 px-4 py-2 text-sm text-white"
        >
          Enregistrer
        </button>
      </form>
    </details>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: { atlas?: string };
}) {
  const supabase = getSupabaseAdmin();
  const [result, list, climates] = await Promise.all([
    supabase.from("vignoble_atlas_copy").select("key, copy"),
    supabase
      .from("wine_regions")
      .select("slug, name_fr")
      .is("deleted_at", null)
      .order("name_fr"),
    supabase
      .from("climate_types")
      .select("slug, name_fr")
      .is("deleted_at", null)
      .order("carousel_order"),
  ]);
  const copies = new Map(
    (result.data ?? []).map((row) => [
      row.key as string,
      row.copy as AtlasCopy,
    ]),
  );
  const regions = (list.data ?? []) as Region[];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-6">
      <div className="mx-auto grid max-w-5xl gap-3">
        <h1 className="text-xl font-semibold">Paramètres</h1>
        <h2 className="text-lg font-medium">Sélection des climats</h2>
        {result.error || climates.error ? (
          <p role="alert" className="text-sm text-red-700">Les textes de la sélection des climats sont indisponibles.</p>
        ) : (
          <AtlasCopyForm
            heading="Écran et cartes des climats"
            formKey={CLIMATE_CATALOG_KEY}
            copy={copies.get(CLIMATE_CATALOG_KEY) ?? {}}
            fields={getClimateCatalogFields(climates.data ?? [])}
            regions={[]}
          />
        )}
        <h2 className="text-lg font-medium">Atlas et carte interactive</h2>
        <p className="text-sm text-slate-600">
          Personnalisez les textes de l’atlas et des panneaux de région. Les
          champs laissés vides utilisent la présentation par défaut.
        </p>
        {searchParams?.atlas === "saved" && (
          <p role="status" className="text-sm text-green-700">
            Textes enregistrés.
          </p>
        )}
        {searchParams?.atlas === "invalid" && (
          <p role="alert" className="text-sm text-red-700">
            Les informations saisies sont invalides.
          </p>
        )}
        {(result.error || list.error || searchParams?.atlas === "error") && (
          <p role="alert" className="text-sm text-red-700">
            Les textes de l’atlas sont indisponibles. Vérifiez la migration
            Supabase avant de les modifier.
          </p>
        )}
        {!result.error && !list.error && (
          <>
            <AtlasCopyForm
              heading="Carte et liste AOP"
              formKey="page"
              copy={copies.get("page") ?? {}}
              regions={regions}
            />
            {regions.map((region) => (
              <AtlasCopyForm
                key={region.slug}
                heading={region.name_fr}
                formKey={region.slug}
                copy={copies.get(region.slug) ?? {}}
                regions={regions}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
