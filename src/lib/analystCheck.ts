import type { AnalystSubmissionInput, DeterministicAnalystResult, DeterministicCheckItem } from './types';

function parsePercentNumber(raw: string): number | null {
  const cleaned = raw.replace(/%/g, '').replace(/,/g, '').trim();
  if (!cleaned) return null;
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const num = Number.parseFloat(match[0]);
  return Number.isFinite(num) ? num : null;
}

export function evaluateAnalystNumbers(input: AnalystSubmissionInput): DeterministicAnalystResult {
  const checks: DeterministicCheckItem[] = [];

  // 1. Largest drop-off stage: transitioning from Step 3 (Mandatory Account Gate: 1,180)
  // into Step 4 (Dietary & Club Info Form: 496) loses 684 users (58.0%).
  const stageText = input.largestDropoffStage.toLowerCase();
  const stagePassed =
    stageText.includes('3') ||
    stageText.includes('account') ||
    stageText.includes('sso') ||
    stageText.includes('gate') ||
    stageText.includes('dietary') ||
    stageText.includes('4');

  checks.push({
    id: 'largest_stage',
    label: 'Largest single-step drop-off stage',
    expected: 'Step 3 → Step 4 (Account Gate to Dietary Form: 684 students lost)',
    submitted: input.largestDropoffStage.trim() || '(blank)',
    passed: stagePassed,
    explanation: stagePassed
      ? 'Correctly located the bottleneck at the Account Gate → Form transition.'
      : 'Check the step-by-step losses: 1,180 → 496 loses 684 users (58.0%), the largest drop in the funnel.',
  });

  // 2. Drop-off percentage for that transition: 684 / 1180 = 57.97% (~58.0%)
  const dropPct = parsePercentNumber(input.largestDropoffPercent);
  const dropPctPassed = dropPct !== null && dropPct >= 56.5 && dropPct <= 59.5;
  checks.push({
    id: 'dropoff_pct',
    label: 'Largest step drop-off percentage',
    expected: '58.0% (684 / 1,180)',
    submitted: input.largestDropoffPercent.trim() || '(blank)',
    passed: dropPctPassed,
    explanation: dropPctPassed
      ? 'Accurate calculation: 684 ÷ 1,180 = 57.97% (58.0%).'
      : 'Divide users lost at that step (684) by users entering Step 3 (1,180) ≈ 58.0%.',
  });

  // 3. Overall conversion rate: 342 / 2400 = 14.25% (~14.3%)
  const overallPct = parsePercentNumber(input.overallConversionPercent);
  const overallPassed = overallPct !== null && overallPct >= 13.8 && overallPct <= 14.7;
  checks.push({
    id: 'overall_conversion',
    label: 'Overall landing-to-confirmation rate',
    expected: '14.25% (342 / 2,400)',
    submitted: input.overallConversionPercent.trim() || '(blank)',
    passed: overallPassed,
    explanation: overallPassed
      ? 'Accurate end-to-end rate: 342 ÷ 2,400 = 14.25%.'
      : 'Divide final confirmations (342) by total landing visits (2,400) = 14.25%.',
  });

  // 4. Mobile completion rate: 142 / 1580 = 8.99% (~9.0%)
  const mobilePct = parsePercentNumber(input.mobileConversionPercent);
  const mobilePassed = mobilePct !== null && mobilePct >= 8.5 && mobilePct <= 9.5;
  checks.push({
    id: 'mobile_conversion',
    label: 'Mobile completion rate',
    expected: '9.0% (142 / 1,580)',
    submitted: input.mobileConversionPercent.trim() || '(blank)',
    passed: mobilePassed,
    explanation: mobilePassed
      ? 'Accurate mobile rate: 142 ÷ 1,580 = 8.99% (vs. 24.4% on Desktop).'
      : 'Divide mobile completions (142) by mobile landing visits (1,580) ≈ 9.0%.',
  });

  const passedCount = checks.filter((c) => c.passed).length;

  return {
    passedCount,
    totalCount: checks.length,
    checks,
  };
}
