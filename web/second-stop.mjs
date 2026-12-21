import {UNITS, money} from './model.mjs';
import {blankItem, priceItem, compareList, shoppingList, listText} from './second-stop-model.mjs';

const $ = id => document.getElementById(id);
const put = (id, text) => { $(id).textContent = text; };
const example = JSON.parse($('example').textContent);
const sides = ['a', 'b'];
const itemFields = ['name', 'need', 'unit'];
const dealFields = ['size', 'packs', 'price'];
const field = (node, key) => node.querySelector('[data-field="' + key + '"]');
const read = (node, keys) => Object.fromEntries(keys.map(k => [k, field(node,k).value.trim()]));
const write = (node, keys, values) => keys.forEach(k => { field(node,k).value = values[k]; });
function element(tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
}
let textToCopy, dirty = false;
function addItem(item) {
  const card = $('item-template').content.firstElementChild.cloneNode(true);
  for (const [key, unit] of Object.entries(UNITS)) field(card, 'unit').add(new Option(unit.label, key));
  write(card, itemFields, item);
  for (const side of sides) {
    const deal = $('deal-template').content.firstElementChild.cloneNode(true);
    deal.dataset.side = side;
    write(deal, dealFields, item[side]);
    card.querySelector('.deals').append(deal);
  }
  card.querySelector('button').addEventListener('click', () => {
    const next = card.nextElementSibling || card.previousElementSibling;
    card.remove();
    changed();
    (next ? field(next, 'name') : $('add')).focus();
  });
  $('items').append(card);
  return card;
}

function drawCard(card, index, stores) {
  const raw = read(card, itemFields);
  card.querySelector('h3').textContent = 'Item ' + (index + 1);
  card.querySelector('button').setAttribute('aria-label', 'Remove item ' + (index + 1) + ' ' + raw.name);
  for (const deal of card.querySelectorAll('fieldset')) {
    const side = deal.dataset.side;
    deal.querySelector('legend').textContent = stores[side] + ' · ' + UNITS[raw.unit].label;
    raw[side] = read(deal, dealFields);
  }
  const note = card.querySelector('.item-note');
  try {
    const row = priceItem(raw, stores);
    const offer = side => {
      const o = row[side];
      return side.toUpperCase() + ' · ' + o.packs + (o.packs === 1n ? ' pack ' : ' packs ') + money(o.total);
    };
    note.classList.remove('error');
    note.textContent = offer('a') + '  /  ' + offer('b');
    return row;
  } catch (e) {
    note.textContent = e.message;
    note.classList.add('error');
    return null;
  }
}

function drawList(rows, result, stores) {
  const plan = $('plan').value === 'best' ? result.best : $('plan').value;
  const stops = shoppingList(rows, plan, result, stores);
  textToCopy = listText(stops, result, plan);
  put('plan-note', plan === 'split' ? money(result.mixed) + ' groceries + ' + money(result.extra) + ' extra travel and time. ' + (result.saving < 0n ? money(-result.saving) + ' more' : money(result.saving) + ' saved') + ' vs the cheapest one-stop shop.'
    : 'One stop at ' + stores[plan] + '. No extra trip.');
  $('stops').replaceChildren();
  for (const stop of stops) {
    const section = document.createElement('div');
    const title = element('h3', stop.name);
    title.append(element('strong', money(stop.subtotal)));
    section.append(title);
    for (const line of stop.lines) {
      const check = document.createElement('input');
      check.type = 'checkbox';
      const label = document.createElement('label');
      const name = element('span', line.name);
      name.append(element('small', line.description));
      label.append(check, name, element('b', money(line.total)));
      section.append(label);
    }
    $('stops').append(section);
  }
  put('list-total', 'Total ' + money(result[plan]));
}

function render() {
  const stores = {a:$('store-a').value.trim() || 'Store A', b:$('store-b').value.trim() || 'Store B'};
  $('manual').hidden = true;
  $('manual').value = '';
  put('copy-message', '');
  const rows = Array.from($('items').children, (card, i) => drawCard(card, i, stores));
  const fees = {trip:$('trip-cost').value, minutes:$('minutes').value, hourly:$('hourly').value};
  put('fee-error', '');
  let result;
  try {
    result = compareList(rows.filter(Boolean), fees);
  } catch (e) {
    if (rows.some(Boolean)) put('fee-error', e.message);
  }
  const valid = Boolean(result) && rows.every(Boolean);
  $('totals').hidden = $('list-body').hidden = !valid;
  $('unavailable').hidden = valid;
  if (!valid) {
    textToCopy = '';
    put('decision', !rows.length ? 'Add your first item' : 'Finish your comparison');
    put('threshold', rows.includes(null) ? 'Check item ' + (rows.indexOf(null) + 1) + ' below.' : $('fee-error').textContent);
    put('extra', '');
    return;
  }
  const {limit, single, saving, best, trip, time} = result;
  const name = result.a === result.b ? 'Either store' : stores[single];
  const decision = saving > 0n ? 'Split the list and save ' + money(saving)
    : saving === 0n ? (limit ? 'The extra stop breaks even' : name + ' covers the list')
    : name + ' alone costs ' + money(-saving) + ' less';
  put('decision', limit === 0n ? name + ' covers the list' : decision);
  put('threshold', limit === 0n ? 'Splitting your list saves nothing, even before travel.'
    : 'A second stop saves money if travel and time cost less than ' + money(limit) + '. Your extra cost is ' + money(result.extra) + '.');
  put('extra', money(trip) + ' travel + ' + money(time) + ' time = ' + money(result.extra) + ' extra.');
  for (const side of sides) {
    put('title-' + side, stores[side]);
    $('plan').querySelector('[value="' + side + '"]').textContent = 'Only ' + stores[side];
  }
  for (const plan of ['a', 'b', 'split']) {
    const skip = plan === 'split' && !limit;
    put('cost-' + plan, skip ? 'No gain' : money(result[plan]));
    $('total-' + plan).classList.toggle('best', plan === best);
  }
  $('plan').querySelector('[value="split"]').disabled = !limit;
  if (!limit && $('plan').value === 'split') $('plan').value = 'best';
  drawList(rows, result, stores);
}

function load(blank) {
  if (dirty && !window.confirm('Replace your current list and trip inputs?')) return;
  const {stores, fees, items} = example;
  $('store-a').value = stores.a;
  $('store-b').value = stores.b;
  $('trip-cost').value = blank ? '0' : fees.trip;
  $('minutes').value = blank ? '0' : fees.minutes;
  $('hourly').value = blank ? '0' : fees.hourly;
  $('items').replaceChildren();
  (blank ? [blankItem()] : items).forEach(addItem);
  $('plan').value = 'best';
  dirty = false;
  put('sample', blank ? 'Enter complete deals in CAD for both stores.' : 'Fictional deals in CAD. Replace the prices and quantities with yours.');
  render();
}
function changed() {
  dirty = true;
  put('sample', 'Use CAD and the same unit for both stores. Check any remaining example values.');
  render();
}
$('shop').addEventListener('input', event => {
  if (event.target.type === 'checkbox' || event.target.id === 'manual') return;
  if (event.target.id === 'plan') render();
  else changed();
});
$('add').addEventListener('click', () => {
  const card = addItem(blankItem());
  changed();
  field(card, 'name').focus();
});
$('reset').addEventListener('click', () => load(false));
$('clear').addEventListener('click', () => load(true));
$('print').addEventListener('click', () => window.print());
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(textToCopy);
    put('copy-message', 'List copied for your shopping trip.');
  } catch {
    $('manual').value = textToCopy;
    $('manual').hidden = false;
    $('manual').select();
    put('copy-message', 'Select and copy your list below.');
  }
});
load(false);
$('shop').hidden = false;
