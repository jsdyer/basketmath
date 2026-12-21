import {cents, integer, quantity, decimal, rational, formatDecimal, money, UNITS} from './model.mjs';

export function blankItem() {
  const pack = () => ({size:'', packs:'1', price:''});
  return {name:'', need:'', unit:'each', a:pack(), b:pack()};
}

export function priceOffer(offer, need, unit, store) {
  if (!Object.hasOwn(UNITS, unit)) throw Error('Choose a unit.');
  const target = quantity(need, unit, 'Amount needed');
  const size = quantity(offer.size, unit, store + ' pack size');
  const multiple = integer(offer.packs, store + ' packs per deal');
  const price = cents(offer.price, store + ' deal price');
  // One deal is indivisible. Round up the deal count before multiplying cents.
  const denominator = target.d * size.n * multiple;
  const deals = (target.n * size.d + denominator - 1n) / denominator;
  const packs = deals * multiple;
  const amount = decimal(offer.size);
  const bought = rational(amount.n * packs, amount.d);
  const requested = decimal(need);
  const extra = rational(bought.n * requested.d - requested.n * bought.d, bought.d * requested.d);
  return {deals, packs, multiple, price, amount, total:deals * price, bought, extra};
}

export function priceItem(item, stores) {
  if (!item.name.trim()) throw Error('Enter an item name.');
  const a = priceOffer(item.a, item.need, item.unit, stores.a);
  const b = priceOffer(item.b, item.need, item.unit, stores.b);
  return {name:item.name.trim(), unit:UNITS[item.unit].label, need:item.need, a, b};
}

export function compareList(rows, fees) {
  if (!rows.length) throw Error('Add an item to compare your list.');
  const trip = cents(fees.trip, 'Extra trip cost');
  const minutes = decimal(fees.minutes, 'Extra minutes', 2);
  const hourly = cents(fees.hourly, 'Hourly value');
  const time = (minutes.n * hourly + 30n * minutes.d) / (60n * minutes.d);
  let a = 0n, b = 0n, mixed = 0n;
  for (const row of rows) {
    a += row.a.total;
    b += row.b.total;
    mixed += row.a.total < row.b.total ? row.a.total : row.b.total;
  }
  const single = a <= b ? 'a' : 'b';
  const limit = (single === 'a' ? a : b) - mixed;
  const extra = trip + time;
  const saving = limit - extra;
  return {a, b, mixed, single, limit, extra, trip, time, saving,
          split:mixed + extra, best:saving > 0n ? 'split' : single};
}

export function shoppingList(rows, plan, result, stores) {
  const stops = {a:{name:stores.a, subtotal:0n, lines:[]}, b:{name:stores.b, subtotal:0n, lines:[]}};
  for (const row of rows) {
    const side = plan === 'split'
      ? row.a.total === row.b.total ? result.single : row.a.total < row.b.total ? 'a' : 'b'
      : plan;
    const offer = row[side];
    const stop = stops[side];
    const group = offer.multiple > 1n ? ' in groups of ' + offer.multiple : '';
    const description = offer.packs + ' × ' + formatDecimal(offer.amount,6) + ' ' + row.unit + group +
      (offer.packs > 1n ? ' · ' + formatDecimal(offer.bought,6) + ' total' : '') +
      (offer.extra.n ? ' (' + formatDecimal(offer.extra,6) + ' extra)' : '');
    stop.lines.push({name:row.name, description, total:offer.total});
    stop.subtotal += offer.total;
  }
  return Object.values(stops).filter(s => s.lines.length);
}

export function listText(stops, result, plan) {
  const lines = ['Basket Math · CAD'];
  for (const stop of stops) {
    lines.push('', stop.name + ' · ' + money(stop.subtotal));
    for (const line of stop.lines) lines.push('[ ] ' + line.name + ' · ' + line.description + ' · ' + money(line.total));
  }
  if (plan === 'split') {
    lines.push('Extra trip ' + money(result.trip) + ' · time ' + money(result.time));
    const gap = result.saving;
    lines.push(money(gap < 0n ? -gap : gap) + (gap < 0n ? ' more' : ' saved') + ' vs the cheapest single stop');
  }
  lines.push('Total ' + money(result[plan]));
  return lines.join('\n');
}
