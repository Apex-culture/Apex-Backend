export const QUIZ_PASS_THRESHOLD_PERCENT = 80;

export interface QuizQuestionForScoring {
  id: string;
  correct_index: number;
  explanation: string;
}

export interface QuizResultSummary {
  village_id: string;
  total_questions: number;
  correct_count: number;
  score_percent: number;
  passed: boolean;
  unlocked_badge_id?: string;
  review: Array<{
    question_id: string;
    selected_index: number | null;
    correct_index: number;
    is_correct: boolean;
    explanation: string;
  }>;
}

/**
 * Chấm điểm Quiz theo quy chuẩn Apex QA-1:
 * Đạt >= 80% mở khóa Huy hiệu Di sản tương ứng; < 80% giữ giải thích và cho phép làm lại.
 */
export function evaluateQuizAnswers(
  villageId: string,
  questions: QuizQuestionForScoring[],
  selectedIndices: Record<string, number>,
  badgeId?: string
): QuizResultSummary {
  const total = questions.length;
  if (total === 0) {
    return {
      village_id: villageId,
      total_questions: 0,
      correct_count: 0,
      score_percent: 0,
      passed: false,
      review: [],
    };
  }

  let correct = 0;
  const review = questions.map((q) => {
    const selected =
      typeof selectedIndices[q.id] === 'number' ? selectedIndices[q.id] : null;
    const isCorrect = selected === q.correct_index;
    if (isCorrect) correct += 1;
    return {
      question_id: q.id,
      selected_index: selected,
      correct_index: q.correct_index,
      is_correct: isCorrect,
      explanation: q.explanation,
    };
  });

  const scorePercent = Math.round((correct / total) * 100);
  const passed = scorePercent >= QUIZ_PASS_THRESHOLD_PERCENT;

  return {
    village_id: villageId,
    total_questions: total,
    correct_count: correct,
    score_percent: scorePercent,
    passed,
    unlocked_badge_id: passed ? badgeId : undefined,
    review,
  };
}
