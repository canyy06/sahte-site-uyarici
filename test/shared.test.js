import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTarget, onceKey, alwaysKey } from '../extension/shared.js';

test('yalnızca http ve https kabul edilir', () => {
  assert.equal(parseTarget('https://ornekbanka.net/a?b=1#c').href, 'https://ornekbanka.net/a?b=1#c');
  assert.equal(parseTarget('http://ornekbanka.net').hostname, 'ornekbanka.net');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'chrome://settings', 'file:///C:/x', 'abc', '', null]) {
    assert.equal(parseTarget(bad), null, String(bad));
  }
});

test('izin anahtarları alan adına özgüdür', () => {
  assert.notEqual(onceKey('a.com'), onceKey('b.a.com'));
  assert.notEqual(onceKey('a.com'), alwaysKey('a.com'));
});
