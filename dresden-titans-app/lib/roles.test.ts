import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRole, roleHas, ROLES, type Permission } from './roles';

test('unbekannte Rollen fallen auf die niedrigste zurück', () => {
  for (const value of [undefined, null, '', 'admin', 'Trainer', { role: 'ADMIN' }]) {
    assert.equal(parseRole(value), 'JUGENDCOACH');
  }
  for (const role of ROLES) assert.equal(parseRole(role), role);
});

test('Rechte pro Rolle', () => {
  const allowed = (p: Permission) => ROLES.filter((r) => roleHas(r, p));
  assert.deepEqual(allowed('CAN_UPLOAD'), ['COACH', 'HEADCOACH', 'ADMIN']);
  assert.deepEqual(allowed('CAN_DELETE'), ['HEADCOACH', 'ADMIN']);
  assert.deepEqual(allowed('CAN_ADMIN'), ['ADMIN']);
});
