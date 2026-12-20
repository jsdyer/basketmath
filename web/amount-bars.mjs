// Display only. Keep exact prices and all ranking decisions in the calculators.
export function amountBars(target, entries, emptyText) {
  target.replaceChildren();
  if (!entries.length) {
    target.textContent = emptyText;
    return;
  }
  const maximum = Math.max(...entries.map(item => item.amount));
  for (const item of entries) {
    const row = document.createElement('div');
    row.className = 'chart-row';
    const label = document.createElement('span');
    label.textContent = item.label;
    const price = document.createElement('b');
    price.textContent = item.display;
    const track = document.createElement('span');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('i');
    bar.style.width = (maximum ? 100 * item.amount / maximum : 0) + '%';
    track.append(bar);
    row.append(label, price, track);
    target.append(row);
  }
}
