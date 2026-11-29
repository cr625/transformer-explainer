// Each BF16 bit pattern is the high half of an IEEE 754 single-precision float.
function decodeRow(encoded) {
  const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
  const bits = new DataView(bytes.buffer);
  const float = new DataView(new ArrayBuffer(4));
  return Array.from({length: qwenBlock47.width}, (_, i) => {
    float.setUint16(0, bits.getUint16(i * 2, true));
    return float.getFloat32(0);
  });
}

const rows = Object.fromEntries(Object.entries(qwenBlock47.rows).map(([word, stages]) =>
  [word, Object.fromEntries(Object.entries(stages).map(([stage, row]) => [stage, decodeRow(row)]))]
));
const stages = [
  ['input', 'Block input'],
  ['attention_update', 'Attention update'],
  ['after_attention', 'After attention addition'],
  ['feed_forward_update', 'Feed-forward update'],
  ['output', 'After feed-forward addition']
];
const dimension = document.getElementById('dimension');
const updates = document.getElementById('updates');
const format = (value, places) => (value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(places);

function renderTrace() {
  const first = dimension.valueAsNumber;
  if (!Number.isInteger(first) || !dimension.validity.valid) return;
  const body = document.getElementById('stages');
  body.replaceChildren();
  for (const [stage, name] of stages) {
    const update = stage.endsWith('_update');
    if (update && !updates.checked) continue;
    const row = body.insertRow();
    row.classList.toggle('update', update);
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = name;
    row.append(heading);
    for (const word of ['distant', 'nearby']) {
      const numbers = document.createElement('div');
      numbers.className = 'numbers';
      for (let i = first; i < Math.min(first + 3, qwenBlock47.width); i++) {
        const item = document.createElement('span');
        item.className = 'coordinate';
        const label = document.createElement('small');
        label.textContent = 'dim ' + i;
        item.append(label, document.createTextNode(format(rows[word][stage][i], 4)));
        item.title = String(rows[word][stage][i]);
        numbers.append(item);
      }
      row.insertCell().append(numbers);
    }
  }
}

dimension.addEventListener('input', renderTrace);
dimension.addEventListener('change', () => {
  const value = Math.round(dimension.valueAsNumber) || 0;
  dimension.value = Math.max(0, Math.min(value, qwenBlock47.width - 1));
  renderTrace();
});
updates.addEventListener('change', renderTrace);
renderTrace();

const {clean, patched} = qwenBlock47.margin;
document.getElementById('margin').textContent =
  'The Yes-minus-No score moves from ' + format(clean, 5) + ' to ' + format(patched, 5) +
  ' nats (' + format(patched - clean, 5) + '). Qwen still favors “No.”';
