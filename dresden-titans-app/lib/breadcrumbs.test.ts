import assert from 'node:assert/strict';
import { test } from 'node:test';
import { breadcrumbs } from './breadcrumbs';

test('Breadcrumbs zeigen deutsche Namen statt Adressen und IDs', () => {
  assert.deepEqual(breadcrumbs('/'), []);
  assert.deepEqual(breadcrumbs('/admin/reviews/cmx123'), [
    { label: 'Verwaltung', href: '/admin' },
    { label: 'Reviews', href: '/admin/reviews' },
    { label: 'Details', href: '/admin/reviews/cmx123' },
  ]);
  assert.equal(breadcrumbs('/masterclasses')[0].label, 'Fortbildungen');
});

test('/toolbox hat keine eigene Seite und bekommt keinen Link', () => {
  assert.equal(breadcrumbs('/toolbox/plans')[0].href, undefined);
});
