import {amountBars} from './amount-bars.mjs';
import {compare, formatDecimal, shelfUnitPrice, UNITS} from './model.mjs';

const bases = {
  mass: {label: '100 g', units: ['g', 'kg', 'oz', 'lb']},
  volume: {label: 'litre', units: ['mL', 'L']},
  sheets: {label: 'sheet', units: ['each']},
};
const form = document.querySelector('#shelf-compare');
const basis = document.querySelector('#basis');
const template = document.querySelector('#package-fields');
const packages = document.querySelector('#packages');

for (const label of ['Package A', 'Package B', 'Package C (optional)']) {
  const card = template.content.cloneNode(true);
  card.querySelector('legend').textContent = label;
  packages.append(card);
}
const cards = Array.from(packages.querySelectorAll('fieldset'));
const chart = document.querySelector('#shelf-bars');
const exampleButton = document.querySelector('#try-example');
const sampleRows = chart ? [...chart.children] : [];
const rowsByBasis = new Map();
let activeBasis;

function showBasis() {
  if (activeBasis) {
    rowsByBasis.set(activeBasis, cards.map(card => ({
      price: card.elements.price.value, size: card.elements.size.value, unit: card.elements.unit.value,
    })));
  }
  activeBasis = basis.value;
  const saved = rowsByBasis.get(activeBasis);
  for (const [i, card] of cards.entries()) {
    const {size, price, unit} = card.elements;
    unit.replaceChildren(...bases[activeBasis].units.map(key => new Option(key === 'each' ? 'sheets' : UNITS[key].label, key)));
    unit.value = saved?.[i].unit ?? bases[activeBasis].units[0];
    size.value = saved?.[i].size ?? '';
    price.value = saved?.[i].price ?? '';
    size.inputMode = activeBasis === 'sheets' ? 'numeric' : 'decimal';
  }
  refresh();
}

function refresh() {
  const amounts = [];
  let unfinished = false;
  for (const [i, card] of cards.entries()) {
    const {price, size, unit} = card.elements;
    const output = card.querySelector('output');
    card.classList.remove('lowest', 'unfinished');
    output.textContent = '';
    if (!price.value.trim() && !size.value.trim()) continue;
    if (!price.value.trim() || !size.value.trim()) {
      output.textContent = 'Enter both a price and a size.';
      card.classList.add('unfinished');
      unfinished = true;
      continue;
    }
    try {
      const rate = shelfUnitPrice(price.value, size.value, unit.value);
      output.textContent = '$' + formatDecimal(rate, 6, 2) + ' per ' + bases[activeBasis].label;
      amounts.push({label: 'Package ' + ['A', 'B', 'C'][i], rate, card});
    } catch (error) {
      output.textContent = error.message;
      card.classList.add('unfinished');
      unfinished = true;
    }
  }
  let verdict = 'Enter two packages to compare.';
  if (unfinished) {
    verdict = 'Complete or clear the unfinished package to compare prices.';
  } else if (amounts.length >= 2) {
    const lowest = amounts.reduce((best, item) => compare(item.rate, best) < 0 ? item.rate : best, amounts[0].rate);
    const winners = amounts.filter(item => compare(item.rate, lowest) === 0).map(item => item.label);
    for (const {card, rate} of amounts) card.classList.toggle('lowest', compare(rate, lowest) === 0);
    verdict = winners.length === 1 ? winners[0] + ' has the lowest unit price.'
      : new Intl.ListFormat('en-CA').format(winners) + ' tie for the lowest unit price.';
  }
  const result = document.querySelector('#verdict');
  result.textContent = verdict;
  result.classList.toggle('complete', !unfinished && amounts.length >= 2);
  if (!chart || !exampleButton) return;
  const example = activeBasis === 'mass' && !unfinished && amounts.length === 0;
  exampleButton.hidden = !example;
  document.querySelector('#chart-title').textContent = (example ? 'Example · price' : 'Your price') + ' per ' + bases[activeBasis].label;
  if (example) chart.replaceChildren(...sampleRows);
  else amountBars(chart, amounts.map(({label, rate}) => ({
    label, amount:Number(rate.n) / Number(rate.d), display:'$' + formatDecimal(rate, 6, 2)
  })), 'Enter a price and package size to see the unit cost.');
}

exampleButton?.addEventListener('click', () => {
  if (activeBasis !== 'mass' || cards.some(card => card.elements.price.value.trim() || card.elements.size.value.trim())) return;
  for (const [i, price, size] of [[0,'3.50','500'], [1,'4.50','750']]) {
    cards[i].elements.price.value = price;
    cards[i].elements.size.value = size;
    cards[i].elements.unit.value = 'g';
  }
  refresh();
  cards[0].elements.price.focus();
});
basis.addEventListener('change', showBasis);
packages.addEventListener('input', refresh);
form.addEventListener('submit', event => event.preventDefault());
showBasis();
form.hidden = false;
