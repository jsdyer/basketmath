import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasComparison} from '../web/priceatlas.mjs';

const reference = {version:1, created:500, product:'Block cheese', area:'British Columbia', month:'2026-10',
  base:{quantity:'500', unit:'g', price:'7.41'}};
const offer = {quantity:'0.4', unit:'kg', price:'6.49'};
const read = changes => atlasComparison(JSON.stringify({...reference, ...changes}), 550);

test('starts at one benchmark package with optional unmodified personal pack', () => {
  assert.equal(read().options[1].price, '');
  assert.equal(read().options[1].quantity, '');
  assert.equal(read({offer}).options[1].unit, 'kg');
  assert.equal(read({offer}).options[1].quantity, '0.4');
  assert.equal(read({offer}).goal.quantity, '500');
});

test('rejects stale, malformed and inconsistent records', () => {
  for (const change of [{created:-200000},{created:1000},{month:'2026-00'},{extra:1},{product:'<img>'},
    ...[{unit:'L'},{unit:'toString'},{quantity:'-1'},{price:'3.999'},{price:2},{deal:'bundle'}]
      .map(bad=>({offer:{...offer,...bad}}))]) assert.throws(()=>read(change));
  assert.throws(()=>atlasComparison(null));
});
