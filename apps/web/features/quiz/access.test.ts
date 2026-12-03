import { describe, expect, it, vi } from "vitest";
import { canAccessQuizContent } from "./access";
import { getOrderedQuizQuestions } from "./queries/quiz.queries";

const { from } = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({ from }),
}));

describe("quiz access", () => {
  it.each([
    ["beginner", true, false, true],
    ["daily", false, false, true],
    ["daily", true, false, false],
    ["intermediate", false, false, true],
    ["intermediate", true, false, false],
    ["expert", true, true, true],
  ])("enforces access for %s (premium-only=%s, member=%s)", (type, is_premium, member, allowed) => {
    expect(canAccessQuizContent({ type, is_premium }, member)).toBe(allowed);
  });

  it("uses the allowed questions in link order in mixed sessions", async () => {
    const questions = [
      { id: "shared", type: "intermediate", is_premium: false, question_fr: "Libre" },
      { id: "locked", type: "expert", is_premium: true, question_fr: "Réservée" },
      { id: "beginner", type: "beginner", is_premium: true, question_fr: "Débutant" },
    ];
    const order = vi.fn().mockResolvedValue({
      data: ["beginner", "locked", "shared"].map((question_id) => ({ question_id })),
      error: null,
    });
    const inQuery = vi.fn().mockResolvedValue({ data: questions, error: null });
    const published = vi.fn().mockReturnValue({ in: inQuery });
    from.mockImplementation((table: string) => ({
      select: () => table === "quiz_questions"
        ? { eq: published }
        : { eq: () => ({ order }) },
    }));

    const free = await getOrderedQuizQuestions("quiz", "fr", false);
    const premium = await getOrderedQuizQuestions("quiz", "fr", true);
    expect(free.map((question) => question.id)).toEqual(["beginner", "shared"]);
    expect(premium.map((question) => question.id)).toEqual(["beginner", "locked", "shared"]);
    expect(published).toHaveBeenCalledWith("status", "published");
  });
});
