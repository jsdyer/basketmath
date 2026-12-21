import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {priceItem, priceOffer, compareList, shoppingList, listText} from '../web/second-stop-model.mjs';

const data = JSON.parse(readFileSync(new URL('../web/second-stop.json',import.meta.url)));
const rows = data.items.map(item => priceItem(item, data.stores));

test('compares one-stop baskets against complete mixed deals plus extra travel', () => {
  const result = compareList(rows, data.fees);
  assert.deepEqual([result.a, result.b, result.mixed, result.split], [2745n, 2683n, 2397n, 2522n]);
  assert.equal(result.best, 'split');
  assert.equal(result.limit, 286n);
  assert.equal(result.saving, 161n);
  const stops = shoppingList(rows, result.best, result, data.stores);
  assert.deepEqual(stops.map(x => x.subtotal), [1049n, 1348n]);
  const text = listText(stops, result, result.best);
  assert.match(text, /groups of 3/);
  assert.match(text, /200 extra/);
  assert.match(text, /Total \$25.22/);
});

test('exact offer math rounds up whole deals and uses cents', () => {
  const a = priceOffer({size:'0.1',packs:'3',price:'1.29'},'0.30','kg','A');
  assert.equal(a.packs, 3n);
  assert.equal(a.extra.n, 0n);
  const b = priceOffer({size:'0.1',packs:'3',price:'1.29'},'0.301','kg','B');
  assert.equal(b.packs, 6n);
  assert.equal(b.total, 258n);
  assert.throws(() => priceOffer({size:'1.5',packs:1,price:'2'},'1','each','B'));
  assert.throws(() => priceOffer({size:1,packs:0,price:'2'},'1','L','B'));
  assert.throws(() => compareList([], data.fees));
  assert.throws(() => compareList(rows, {...data.fees, trip:'-1'}));
});

test('time is optional, ties avoid the second trip and single-store lists skip fees', () => {
  const r = compareList(rows, {...data.fees, hourly:18});
  assert.equal(r.time, 300n);
  assert.equal(r.best, 'b');
  assert.equal(r.saving, -139n);
  const tie = compareList(rows, {...data.fees, trip:'2.86'});
  assert.equal(tie.best, 'b');
  assert.equal(tie.saving, 0n);
  const single = shoppingList(rows, r.best, r, data.stores);
  assert.equal(single.length, 1);
  assert.equal(single[0].subtotal, 2683n);
  const more = compareList([...rows, rows[0]], data.fees);
  assert.equal(more.b, 3232n);
  assert.equal(more.mixed, 2946n);
  assert.equal(compareList([rows[0]], data.fees).limit, 0n);
});
