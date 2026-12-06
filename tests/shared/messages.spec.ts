import { assert, test } from 'orca/testing';

import { messagesFor } from '@/shared/messages';

test('falls back to English when Orca uses a language without a table', () => {
  const messages = messagesFor('fr-FR');
  assert.equal(messages.groups.attention, 'Needs you');
  assert.equal(messages.needYouCount(2), '2 need you');
  assert.equal(messages.notifications.needsYouTitle(1), 'An agent needs you');
});

test('translates Portuguese texts, including singular and plural counts', () => {
  const messages = messagesFor('pt-BR');
  assert.equal(messages.groups.attention, 'Precisa de você');
  assert.equal(messages.needYouCount(1), '1 precisa de você');
  assert.equal(messages.needYouCount(2), '2 precisam de você');
  assert.equal(messages.notifications.needsYouTitle(1), 'Um agente precisa de você');
  assert.equal(messages.notifications.needsYouTitle(2), '2 agentes precisam de você');
  assert.equal(messages.couldNotOpen('Docs', 'gone'), 'Não foi possível abrir Docs: gone');
  assert.equal(messages.listLabel('Em execução', 'loja'), 'Em execução · loja');
});

test('translates Spanish texts, including singular and plural counts', () => {
  const messages = messagesFor('es-ES');
  assert.equal(messages.groups.attention, 'Te necesita');
  assert.equal(messages.needYouCount(1), '1 te necesita');
  assert.equal(messages.needYouCount(2), '2 te necesitan');
  assert.equal(messages.notifications.finishedTitle(1), 'Un agente ha terminado');
  assert.equal(messages.notifications.finishedTitle(2), '2 agentes han terminado');
  assert.equal(messages.statusBar.tooltip({ attention: 1, done: 1, running: 2 }), '1 te necesita · 2 en ejecución · 1 finalizado');
});

test('translates Korean texts, including singular and plural counts', () => {
  const messages = messagesFor('ko-KR');
  assert.equal(messages.groups.attention, '확인 필요');
  assert.equal(messages.needYouCount(1), '1개 확인 필요');
  assert.equal(messages.needYouCount(2), '2개 확인 필요');
  assert.equal(messages.notifications.needsYouTitle(1), '에이전트 하나가 확인을 기다립니다');
  assert.equal(messages.notifications.needsYouTitle(2), '에이전트 2개가 확인을 기다립니다');
  assert.equal(messages.couldNotOpen('Docs', 'gone'), 'Docs을(를) 열지 못했습니다: gone');
  assert.equal(messages.listLabel('실행 중', '상점'), '실행 중 · 상점');
});
