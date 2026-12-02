import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAnalystNumbers } from './analystCheck';

test('passes all deterministic checks when exact funnel answers are submitted', () => {
  const result = evaluateAnalystNumbers({
    largestDropoffStage: 'Step 3 Mandatory Account Gate to Step 4 Dietary Form',
    largestDropoffPercent: '58.0%',
    overallConversionPercent: '14.25%',
    mobileConversionPercent: '9.0%',
    explanation: 'Mandatory SSO causes mobile students to abandon.',
  });

  assert.equal(result.passedCount, 4);
  assert.equal(result.totalCount, 4);
  assert.ok(result.checks.every((c) => c.passed));
});

test('flags incorrect percentages while accepting reasonable rounding', () => {
  const result = evaluateAnalystNumbers({
    largestDropoffStage: 'Landing Page',
    largestDropoffPercent: '25%',
    overallConversionPercent: '14.3%',
    mobileConversionPercent: '24.4%',
    explanation: 'Instagram traffic is lower.',
  });

  assert.equal(result.passedCount, 1);
  assert.equal(result.checks.find((c) => c.id === 'overall_conversion')?.passed, true);
  assert.equal(result.checks.find((c) => c.id === 'dropoff_pct')?.passed, false);
  assert.equal(result.checks.find((c) => c.id === 'mobile_conversion')?.passed, false);
});
