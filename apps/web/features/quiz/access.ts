type QuizAccess = {
  type: string;
  is_premium: boolean | null;
};

export function canAccessQuizContent(content: QuizAccess, isPremium: boolean): boolean {
  return content.type === "beginner" || content.is_premium === false || isPremium;
}
