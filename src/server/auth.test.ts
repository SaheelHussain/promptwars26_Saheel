import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AuthError,
  loginEmailAccount,
  loginPersonaAccount,
  registerEmailAccount,
  verifySessionToken,
} from './auth.ts';

test('registers two distinct email users with isolated workspaces and verifies scrypt + HMAC tokens', () => {
  const uniqueSuffix = Date.now().toString(36);
  const emailA = `alice.${uniqueSuffix}@example.com`;
  const emailB = `bob.${uniqueSuffix}@example.com`;

  const regA = registerEmailAccount({
    email: emailA,
    password: 'password123',
    displayName: 'Alice Test',
    stage: 'college',
  });
  assert.ok(regA.token.includes('.'));
  assert.equal(regA.account.email, emailA);
  assert.equal(regA.account.stage, 'college');
  assert.equal(regA.workspace.profile.pathChosen, false);
  assert.equal(verifySessionToken(regA.token)?.uid, regA.account.uid);
  assert.equal(verifySessionToken(regA.token)?.exp, undefined);

  const regB = registerEmailAccount({
    email: emailB,
    password: 'secret456',
    displayName: 'Bob Test',
    stage: 'internship',
    targetRole: 'ux_designer',
  });
  assert.notEqual(regA.account.uid, regB.account.uid);
  assert.equal(regB.workspace.stage, 'internship');
  assert.equal(regB.workspace.targetRole, 'ux_designer');
  assert.equal(regB.workspace.profile.pathChosen, true);
  assert.notEqual(
    verifySessionToken(regA.token)?.workspaceId,
    verifySessionToken(regB.token)?.workspaceId
  );

  // Duplicate email throws 409
  assert.throws(
    () =>
      registerEmailAccount({
        email: emailA.toUpperCase(),
        password: 'password123',
        displayName: 'Alice Dup',
      }),
    (err: unknown) => err instanceof AuthError && err.status === 409
  );

  // Wrong password throws 401
  assert.throws(
    () => loginEmailAccount({ email: emailA, password: 'wrong-password' }),
    (err: unknown) => err instanceof AuthError && err.status === 401
  );

  // Valid login succeeds and preserves user displayName
  const loginA = loginEmailAccount({ email: emailA, password: 'password123' });
  assert.equal(loginA.account.displayName, 'Alice Test');
  assert.equal(loginA.account.uid, regA.account.uid);

  // Tampered token fails verification
  const tampered = `${regA.token.slice(0, -4)}xxxx`;
  assert.equal(verifySessionToken(tampered), null);
});

test('supports preset and custom quick learner personas with verified tokens', () => {
  const preset = loginPersonaAccount({ presetId: 'aarav_class10' });
  assert.equal(preset.account.displayName, 'Aarav Mehta');
  assert.equal(preset.account.stage, 'class_10');
  assert.equal(preset.account.provider, 'persona');
  assert.equal(preset.workspace.stage, 'class_10');
  assert.equal(preset.workspace.profile.pathChosen, true);
  assert.ok(verifySessionToken(preset.token));

  const custom = loginPersonaAccount({
    displayName: 'Zara Khan',
    stage: 'dream_job',
    targetRole: 'product_manager',
  });
  assert.equal(custom.account.displayName, 'Zara Khan');
  assert.equal(custom.account.stage, 'dream_job');
  assert.equal(custom.workspace.targetRole, 'product_manager');
  assert.equal(custom.workspace.profile.pathChosen, true);
  assert.notEqual(
    verifySessionToken(preset.token)?.workspaceId,
    verifySessionToken(custom.token)?.workspaceId
  );
});
