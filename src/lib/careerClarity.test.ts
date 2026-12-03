import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCareerClaritySnapshot } from './careerClarity';
import type { EvidenceLevel, RoleId } from './types';

test('starts with the first untested role when no work samples are complete', () => {
  const snapshot = buildCareerClaritySnapshot({}, {});

  assert.deepEqual(snapshot.testedRoleIds, []);
  assert.equal(snapshot.nextRoleId, 'data_analyst');
  assert.equal(snapshot.evidencedSkillCount, 0);
});

test('summarizes work-sample reflections without ranking careers', () => {
  const experiments = {
    data_analyst: { reflection: { enjoyed: 'yes' } },
    ux_designer: { reflection: { enjoyed: 'somewhat' } },
  } satisfies Partial<Record<RoleId, { reflection?: { enjoyed: 'yes' | 'somewhat' | 'no' } }>>;

  const snapshot = buildCareerClaritySnapshot(experiments, {});

  assert.deepEqual(snapshot.testedRoleIds, ['data_analyst', 'ux_designer']);
  assert.equal(snapshot.nextRoleId, 'software_engineer');
  assert.deepEqual(snapshot.enjoymentSignals, [
    { roleId: 'data_analyst', enjoyed: 'yes' },
    { roleId: 'ux_designer', enjoyed: 'somewhat' },
  ]);
});

test('counts assessed and practised skills, not self-reported claims', () => {
  const skillEvidence = {
    analysis: { level: 'assessed_in_task' },
    communication: { level: 'practised' },
    leadership: { level: 'self_reported' },
    coding: { level: 'not_evidenced' },
  } satisfies Record<string, { level: EvidenceLevel }>;

  const snapshot = buildCareerClaritySnapshot({}, skillEvidence);

  assert.equal(snapshot.evidencedSkillCount, 2);
});
