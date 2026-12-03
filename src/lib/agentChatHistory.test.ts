import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearAgentChatHistory,
  getAgentChatStorageKey,
  loadAgentChatHistory,
  saveAgentChatHistory,
} from './agentChatHistory';
import type { AgentChatMessage } from './agentChatHistory';

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

test('stores and restores messages including proposed actions for one account', () => {
  const storage = createMemoryStorage();
  const key = getAgentChatStorageKey({ uid: 'user-123', provider: 'email' });
  const history: AgentChatMessage[] = [
    { role: 'user', text: 'I have three hours this week.' },
    {
      role: 'agent',
      text: 'I can adjust your plan.',
      insight: 'A focused plan keeps your remaining workload realistic.',
      action: {
        type: 'update_constraints',
        label: 'Update to 3 hrs/wk',
        weeklyHours: 3,
        scopeMode: 'focused',
      },
    },
  ];

  saveAgentChatHistory(storage, key, history);

  assert.deepEqual(loadAgentChatHistory(storage, key), history);
});

test('keeps histories isolated by account and clears history on sign-out', () => {
  const storage = createMemoryStorage();
  const firstAccountKey = getAgentChatStorageKey({ uid: 'user-123', provider: 'email' });
  const secondAccountKey = getAgentChatStorageKey({ uid: 'user-456', provider: 'email' });
  const history: AgentChatMessage[] = [{ role: 'user', text: 'My question' }];

  saveAgentChatHistory(storage, firstAccountKey, history);

  assert.deepEqual(loadAgentChatHistory(storage, secondAccountKey), []);
  clearAgentChatHistory(storage, firstAccountKey);
  assert.deepEqual(loadAgentChatHistory(storage, firstAccountKey), []);
});
