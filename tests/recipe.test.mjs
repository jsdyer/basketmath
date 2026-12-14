import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeTarget} from '../web/model.mjs';

test('Only one decimal weight can arrive from a recipe', () => {
  for (const unit of ['g', 'kg', 'lb', 'oz']) {
    assert.deepEqual(recipeTarget('#recipe=0.234567&unit='+unit), {quantity:'0.234567',unit});
  }
  for (const fragment of ['1&unit=each', '1&unit=mL', '-1&unit=g', '0&unit=g', '1e4&unit=g',
    '1.0000001&unit=g', '10000000000&unit=g', '1&unit=kg&name=test', '2&unit=g&unit=g']) {
    assert.throws(() => recipeTarget('#recipe='+fragment));
  }
});
