import type {
  AgentProposedAction,
  AuthProviderType,
  CareerStage,
  RoleId,
} from './types';

export interface AgentChatMessage {
  role: 'user' | 'agent';
  text: string;
  insight?: string;
  action?: AgentProposedAction | null;
}

interface AgentChatOwner {
  uid: string;
  provider: AuthProviderType;
}

type AgentChatStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const STORAGE_KEY_PREFIX = 'fork:career-agent-chat:v1:';
const ACTION_TYPES: readonly AgentProposedAction['type'][] = [
  'update_constraints',
  'navigate',
  'start_experiment',
];
const ROLE_IDS: readonly RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];
const CAREER_STAGES: readonly CareerStage[] = [
  'class_10',
  'intermediate',
  'college',
  'internship',
  'dream_job',
];
const VIEWS: readonly NonNullable<AgentProposedAction['view']>[] = [
  'discover',
  'experiments',
  'career_map',
  'evidence',
  'opportunities',
];

function isOneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && options.some((option) => option === value);
}

function isAgentProposedAction(value: unknown): value is AgentProposedAction {
  if (typeof value !== 'object' || value === null) return false;
  const action = value as Record<string, unknown>;
  return (
    isOneOf(action.type, ACTION_TYPES) &&
    typeof action.label === 'string' &&
    (action.targetRole === undefined || isOneOf(action.targetRole, ROLE_IDS)) &&
    (action.weeklyHours === undefined || typeof action.weeklyHours === 'number') &&
    (action.scopeMode === undefined ||
      action.scopeMode === 'full' ||
      action.scopeMode === 'focused') &&
    (action.stage === undefined || isOneOf(action.stage, CAREER_STAGES)) &&
    (action.view === undefined || isOneOf(action.view, VIEWS))
  );
}

function isAgentChatMessage(value: unknown): value is AgentChatMessage {
  if (typeof value !== 'object' || value === null) return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === 'user' || message.role === 'agent') &&
    typeof message.text === 'string' &&
    (message.insight === undefined || typeof message.insight === 'string') &&
    (message.action === undefined ||
      message.action === null ||
      isAgentProposedAction(message.action))
  );
}

export function getAgentChatStorageKey(owner: AgentChatOwner | null): string {
  const identity = owner ? `${owner.provider}:${owner.uid}` : 'guest';
  return `${STORAGE_KEY_PREFIX}${encodeURIComponent(identity)}`;
}

export function loadAgentChatHistory(
  storage: Pick<AgentChatStorage, 'getItem'>,
  key: string
): AgentChatMessage[] {
  const serialized = storage.getItem(key);
  if (serialized === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch (error) {
    console.warn('[Career Agent] Saved chat history is invalid JSON.', error);
    return [];
  }

  if (!Array.isArray(parsed)) {
    console.warn('[Career Agent] Saved chat history is not a message list.');
    return [];
  }

  const messages = parsed.filter(isAgentChatMessage);
  if (messages.length !== parsed.length) {
    console.warn('[Career Agent] Ignored invalid saved chat messages.');
  }
  return messages;
}

export function saveAgentChatHistory(
  storage: Pick<AgentChatStorage, 'setItem'>,
  key: string,
  messages: AgentChatMessage[]
): void {
  storage.setItem(key, JSON.stringify(messages));
}

export function clearAgentChatHistory(
  storage: Pick<AgentChatStorage, 'removeItem'>,
  key: string
): void {
  storage.removeItem(key);
}
