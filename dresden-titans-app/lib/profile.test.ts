import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avatarError, parseNotifications, profileSchema } from './profile';

test('Profil: Rolle lässt sich nicht mitschicken, Team nur aus der Liste', () => {
  const valid = { firstName: ' Kim ', lastName: '', team: 'U14' };
  assert.deepEqual(profileSchema.parse({ ...valid, role: 'ADMIN' }), { ...valid, firstName: 'Kim' });
  assert.equal(profileSchema.safeParse({ ...valid, team: '' }).success, true);
  assert.equal(profileSchema.safeParse({ ...valid, team: 'U99' }).success, false);
  assert.equal(profileSchema.safeParse({ ...valid, firstName: '  ' }).success, false);
});

test('Avatar: nur Bilder bis 5 MB', () => {
  const file = (size: number, type: string) => new File([new Uint8Array(size)], 'x', { type });
  assert.equal(avatarError(file(10, 'image/png')), null);
  assert.ok(avatarError(file(10, 'image/svg+xml')));
  assert.ok(avatarError(file(0, 'image/png')));
  assert.ok(avatarError(file(5 * 1024 * 1024 + 1, 'image/png')));
  assert.ok(avatarError('kein File'));
});

test('Benachrichtigungen sind an, bis sie abgeschaltet werden', () => {
  assert.deepEqual(parseNotifications(undefined), { drillApproved: true, drillFeedback: true, drillSubmitted: true });
  assert.deepEqual(parseNotifications({ drillFeedback: false }), { drillApproved: true, drillFeedback: false, drillSubmitted: true });
});
