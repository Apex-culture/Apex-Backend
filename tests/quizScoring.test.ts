import { describe, expect, it } from 'vitest';
import {
  evaluateQuizAnswers,
  QUIZ_PASS_THRESHOLD_PERCENT,
} from '../src/shared/utils/quizScoring';

const SAMPLE_QUESTIONS = [
  { id: 'q1', correct_index: 1, explanation: 'Giải thích 1' },
  { id: 'q2', correct_index: 0, explanation: 'Giải thích 2' },
  { id: 'q3', correct_index: 2, explanation: 'Giải thích 3' },
  { id: 'q4', correct_index: 3, explanation: 'Giải thích 4' },
  { id: 'q5', correct_index: 1, explanation: 'Giải thích 5' },
];

describe('quizScoring (>= 80% pass threshold)', () => {
  it('unlocks badge when score is >= 80%', () => {
    expect(QUIZ_PASS_THRESHOLD_PERCENT).toBe(80);
    const result = evaluateQuizAnswers(
      'v-thanh-ha',
      SAMPLE_QUESTIONS,
      { q1: 1, q2: 0, q3: 2, q4: 3, q5: 0 }, // 4/5 = 80%
      'badge-thanh-ha'
    );
    expect(result.correct_count).toBe(4);
    expect(result.score_percent).toBe(80);
    expect(result.passed).toBe(true);
    expect(result.unlocked_badge_id).toBe('badge-thanh-ha');
    expect(result.review).toHaveLength(5);
  });

  it('does not unlock badge when score is < 80% and returns explanations', () => {
    const result = evaluateQuizAnswers(
      'v-thanh-ha',
      SAMPLE_QUESTIONS,
      { q1: 1, q2: 0, q3: 2, q4: 0, q5: 0 }, // 3/5 = 60%
      'badge-thanh-ha'
    );
    expect(result.correct_count).toBe(3);
    expect(result.score_percent).toBe(60);
    expect(result.passed).toBe(false);
    expect(result.unlocked_badge_id).toBeUndefined();
    expect(result.review[3].is_correct).toBe(false);
    expect(result.review[3].explanation).toBe('Giải thích 4');
  });
});
