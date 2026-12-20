import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NAV_ITEMS, MORE_ITEMS, activeTab, isActive } from './navigation';

test('Aktiver Tab auch auf Unterseiten, "/" nur exakt', () => {
  assert.equal(activeTab('/'), '/');
  assert.equal(activeTab('/drills/abc'), '/drills');
  assert.equal(activeTab('/practice-plans/new'), '/practice-plans');
  assert.equal(activeTab('/playlists'), '/playlists');
  assert.equal(isActive('/', '/drills'), false);
});

test('Mehr ist aktiv für Profil, Resources, Fortbildungen und Verwaltung', () => {
  for (const path of ['/profile', '/resources/x', '/masterclasses', '/admin', '/admin/users', '/admin/reviews/1']) {
    assert.equal(activeTab(path), 'more', path);
  }
});

test('/toolbox/plans hat keinen aktiven Tab', () => {
  assert.equal(activeTab('/toolbox/plans'), null);
});

test('Admin ist unter Coaches & Rollen nicht aktiv', () => {
  assert.equal(isActive('/admin', '/admin/users'), false);
  assert.equal(isActive('/admin', '/admin/content'), true);
});

test('Admin-Punkte verlangen immer CAN_ADMIN', () => {
  for (const item of [...NAV_ITEMS, ...MORE_ITEMS].filter((i) => i.href.startsWith('/admin'))) {
    assert.equal(item.permission, 'CAN_ADMIN', item.href);
  }
});
