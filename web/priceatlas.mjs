// One same-tab transfer. Never put prices in links or read a saved comparison.
import {UNITS, newOption, validateState, calculate} from './model.mjs';

export const transferKey = 'coolcode:basketmath:priceatlas:v1';

function check(condition) {
  if (!condition) throw Error('Invalid or expired Price Atlas comparison');
}

function fields(value, keys) {
  check(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key)));
}

function pack(value) {
  fields(value, ['unit', 'quantity', 'price']);
  check(Object.values(value).every(v => typeof v === 'string' && v.length <= 20 && v.trim() === v));
  check(Object.hasOwn(UNITS, value.unit));
  return {quantity:value.quantity, unit:value.unit, price:value.price};
}

export function atlasComparison(raw, now = Date.now()) {
  check(typeof raw === 'string' && raw.length < 2048);
  const data = JSON.parse(raw);
  const hasOffer = !!data && Object.hasOwn(data, 'offer');
  fields(data, ['version','created','product','area','month','base', ...(hasOffer ? ['offer'] : [])]);
  const {version, created, product, area, month} = data;
  check(version === 1 && Number.isSafeInteger(created) && created <= now && now-created <= 120000);
  check([product,area].every(v => typeof v === 'string' && v.trim() && v.length <= 64 && !/[<>\p{C}]/u.test(v)));
  check(typeof month === 'string' && /^\d{4}-(0[1-9]|1[012])$/.test(month));

  const base = pack(data.base);
  const goal = {quantity:base.quantity, unit:base.unit, tax:'0', taxBasis:'after', allowExtra:true, takeFree:true};
  const options = [
    {...newOption(1), ...base, name:product+' · '+area+' average · '+month},
    {...newOption(2), ...(hasOffer ? pack(data.offer) : {unit:base.unit}), name:product+' · my offer'}
  ];
  // Use the same precision, count and dimension checks as the calculator.
  calculate(options[0], goal);
  if (hasOffer) calculate(options[1], goal);
  return validateState({version:1, goal, options});
}
