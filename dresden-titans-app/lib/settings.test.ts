import assert from 'node:assert/strict';
import { test } from 'node:test';
import { systemSettingsSchema } from './validations/settings';

const valid = {
  maintenanceMode: false,
  announcementActive: false,
  announcementText: '',
  maxUploadSizeMB: 50,
  emailTemplateApproved: 'a',
  emailTemplateRejected: 'b',
  emailTemplateRevision: 'c',
  activeCategories: ['SHOOTING'],
};

const fieldOf = (input: unknown) => {
  const result = systemSettingsSchema.safeParse(input);
  return result.success ? null : result.error.issues[0].path[0];
};

test('Einstellungen: gültige Werte, Text wird getrimmt', () => {
  const result = systemSettingsSchema.parse({ ...valid, emailTemplateApproved: '  Hallo  ' });
  assert.equal(result.emailTemplateApproved, 'Hallo');
});

test('Einstellungen: Ankündigung ist nur mit Text aktiv', () => {
  assert.equal(fieldOf({ ...valid, announcementActive: true, announcementText: '   ' }), 'announcementText');
  assert.equal(fieldOf({ ...valid, announcementActive: true, announcementText: 'Hallo' }), null);
  assert.equal(fieldOf({ ...valid, announcementText: 'x'.repeat(301) }), 'announcementText');
});

test('Einstellungen: Upload-Limit ganze Zahl von 1 bis 500', () => {
  for (const bad of [0, 501, 1.5, NaN, '50']) assert.equal(fieldOf({ ...valid, maxUploadSizeMB: bad }), 'maxUploadSizeMB');
  for (const good of [1, 500]) assert.equal(fieldOf({ ...valid, maxUploadSizeMB: good }), null);
});

test('Einstellungen: Mailvorlagen nicht leer und begrenzt', () => {
  assert.equal(fieldOf({ ...valid, emailTemplateRejected: '  ' }), 'emailTemplateRejected');
  assert.equal(fieldOf({ ...valid, emailTemplateRevision: 'x'.repeat(2001) }), 'emailTemplateRevision');
});

test('Einstellungen: Mailvorlagen nur mit bekannten Platzhaltern', () => {
  assert.equal(fieldOf({ ...valid, emailTemplateApproved: '{{name}} {{ title }} {{comment}} {{link}}' }), null);
  for (const bad of ['{{titel}}', '{{Name}}', '{{}}', '{{drill-titel}}', '{{constructor}}', '{{titel\n}}']) {
    const result = systemSettingsSchema.safeParse({ ...valid, emailTemplateApproved: `Hallo {{name}} ${bad}` });
    assert.ok(result.error?.issues[0].message.startsWith(bad), bad);
  }
});

test('Einstellungen: mindestens eine bekannte Kategorie', () => {
  assert.equal(fieldOf({ ...valid, activeCategories: [] }), 'activeCategories');
  assert.equal(fieldOf({ ...valid, activeCategories: ['GIBTS_NICHT'] }), 'activeCategories');
});
