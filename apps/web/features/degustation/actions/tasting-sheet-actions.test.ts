import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyTastingDraft, draftToInsert } from "../tasting/tasting-draft";
import { saveTastingSheetAction } from "./tasting-sheet-actions";

const { getUser, lookup, insert, access } = vi.hoisted(() => ({
  getUser: vi.fn(),
  lookup: vi.fn(),
  insert: vi.fn(),
  access: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("../queries/tasting-access", () => ({ getTastingCreationStatus: access }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({
    auth: { getUser },
    from: () => ({
      select: () => ({
        eq: () => ({ eq: () => ({ maybeSingle: lookup }) }),
      }),
      insert: (row: unknown) => ({
        select: () => ({ single: () => insert(row) }),
      }),
    }),
  }),
}));

const draftId = "2f9f648a-b248-4b79-9c2c-55abdc711bf4";
const payload = draftToInsert({
  ...createEmptyTastingDraft(),
  wine_name: "Wine",
  wine_type: "red",
});

beforeEach(() => {
  vi.resetAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "account" } }, error: null });
  lookup.mockResolvedValue({ data: null, error: null });
  access.mockResolvedValue("available");
  insert.mockResolvedValue({ data: { id: draftId }, error: null });
});

describe("saving a completed tasting", () => {
  it("writes with the stable draft identifier", async () => {
    await expect(saveTastingSheetAction(draftId, payload)).resolves.toEqual({ ok: true, id: draftId });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ id: draftId, user_id: "account" }));
  });

  it("never inserts when Premium is required", async () => {
    access.mockResolvedValue("premium_required");
    await expect(saveTastingSheetAction(draftId, payload)).resolves.toEqual({
      ok: false, error: "PREMIUM_REQUIRED",
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it("handles a different draft consuming the quota after the initial check", async () => {
    insert.mockResolvedValue({ data: null, error: { code: "P0520" } });
    await expect(saveTastingSheetAction(draftId, payload)).resolves.toEqual({
      ok: false, error: "PREMIUM_REQUIRED",
    });
  });

  it.each(["P0520", "23505"])("returns the existing sheet for a repeated submission (%s)", async (code) => {
    insert.mockResolvedValue({ data: null, error: { code } });
    lookup.mockResolvedValueOnce({ data: null }).mockResolvedValueOnce({ data: { id: draftId } });
    await expect(saveTastingSheetAction(draftId, payload)).resolves.toEqual({ ok: true, id: draftId });
  });

  it("does not finalize an unfinished draft", async () => {
    await expect(saveTastingSheetAction(draftId, { ...payload, wine_name: "" })).resolves.toEqual({
      ok: false, error: "DB_ERROR",
    });
    expect(insert).not.toHaveBeenCalled();
  });
});
