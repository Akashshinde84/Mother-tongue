import test from 'node:test';
import assert from 'node:assert/strict';
import {publicConfiguration} from '../vite.config.js';
import {errorMessage} from '../src/api/errors.js';
test('production public config defaults to same-origin and rejects credentials/HTTP', () => {
  assert.equal(publicConfiguration({},true),'/');
  assert.equal(publicConfiguration({VITE_API_URL:'https://api.example.invalid'},true),'https://api.example.invalid');
  for (const value of ['http://api.example.invalid','https://user:password@api.example.invalid','https://api.example.invalid/?token=private']) {
    assert.throws(()=>publicConfiguration({VITE_API_URL:value},true));
  }
  assert.throws(()=>publicConfiguration({VITE_ANTHROPIC_API_KEY:'synthetic-private'},true));
});
test('network timeouts show a useful retry message', () => {
  assert.match(errorMessage({code:'ECONNABORTED'}),/timed out/);
});
