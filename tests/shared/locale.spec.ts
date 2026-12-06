import { assert, test } from 'orca/testing';

import { resolveLocale } from '@/shared/locale';

test('resolves Orca locales to a shipped table', () => {
  assert.equal(resolveLocale('pt-BR'), 'pt-BR');
  assert.equal(resolveLocale('pt-PT'), 'pt-BR');
  assert.equal(resolveLocale('es-ES'), 'es-ES');
  assert.equal(resolveLocale('es-MX'), 'es-ES');
  assert.equal(resolveLocale('en-US'), 'en');
  assert.equal(resolveLocale('ko-KR'), 'en');
  assert.equal(resolveLocale(undefined), 'en');
  assert.equal(resolveLocale(''), 'en');
});
