/**
 * Per-level scoring rules, completion bonuses, time bonuses,
 * and failure penalties for Mini Civilization.
 */
export const LEVEL_SCORING_RULES = {
  1: { completionBonus: 200, timeBonusPerSec: 1, failurePenalty: 50 },
  2: { completionBonus: 350, timeBonusPerSec: 1.5, failurePenalty: 100 },
  3: { completionBonus: 500, timeBonusPerSec: 2, failurePenalty: 150 },
  4: { completionBonus: 700, timeBonusPerSec: 2.5, failurePenalty: 200 },
  5: { completionBonus: 1000, timeBonusPerSec: 3, failurePenalty: 300 }
};

export class ScoreManager {
  constructor(state) {
    this.state = state;
  }

  getRules(levelId) {
    return LEVEL_SCORING_RULES[levelId] || LEVEL_SCORING_RULES[1];
  }

  awardLevelCompletion(levelId, remainingSeconds) {
    const rules = this.getRules(levelId);
    const timeBonus = Math.floor(Math.max(0, remainingSeconds) * rules.timeBonusPerSec);
    const totalBonus = rules.completionBonus + timeBonus;
    this.state.addScore(totalBonus);
    return { completionBonus: rules.completionBonus, timeBonus, totalBonus };
  }

  applyFailurePenalty(levelId) {
    const rules = this.getRules(levelId);
    this.state.score = Math.max(0, this.state.score - rules.failurePenalty);
    this.state.notify();
    return rules.failurePenalty;
  }
}
