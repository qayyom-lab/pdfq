// Office-style colour palette. Every <input type="color"> on the page becomes a swatch button that opens it.
// The original input stays in the page (hidden) so the rest of the code keeps reading and setting .value.
const THEME = ['#ffffff', '#000000', '#162338', '#0a817d', '#19b9b0', '#2563eb', '#f59e0b', '#dc2626', '#7c3aed', '#15803d'];
const STANDARD = ['#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'];
const SHADES = [.8, .6, .4, -.25, -.5];
function shade(hex, amount) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = value => Math.round(amount >= 0 ? value + (255 - value) * amount : value * (1 + amount));
  return '#' + [r, g, b].map(value => mix(value).toString(16).padStart(2, '0')).join('');
}
function columns() {
  return THEME.map((base, index) => {
    if (index === 0) return [base, '#f2f2f2', '#d9d9d9', '#bfbfbf', '#a6a6a6', '#808080'];
    if (index === 1) return [base, '#7f7f7f', '#595959', '#404040', '#262626', '#0d0d0d'];
    return [base, ...SHADES.map(amount => shade(base, amount))];
  });
}
let open;
function closePalette() {
  if (!open) return;
  open.popover.remove();
  open.button.setAttribute('aria-expanded', 'false');
  open = undefined;
}
function swatch(hex, label, onPick, selected) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'palette-swatch';
  item.style.background = hex;
  item.title = label || hex;
  item.setAttribute('aria-label', label || hex);
  if (selected) item.setAttribute('aria-current', 'true');
  item.onclick = () => onPick(hex);
  return item;
}
function show(input, button) {
  closePalette();
  const popover = document.createElement('div');
  popover.className = 'palette';
  popover.setAttribute('role', 'dialog');
  popover.setAttribute('aria-label', 'Colours');
  const current = input.value.toLowerCase();
  const pick = hex => {
    input.value = hex;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    closePalette();
    button.focus();
  };
  const auto = document.createElement('button');
  auto.type = 'button';
  auto.className = 'palette-auto';
  auto.innerHTML = '<i></i>Automatic';
  auto.onclick = () => pick('#000000');
  const heading = text => Object.assign(document.createElement('h6'), { textContent: text });
  const grid = document.createElement('div');
  grid.className = 'palette-grid';
  for (const column of columns()) {
    const stack = document.createElement('div');
    column.forEach((hex, row) => stack.append(swatch(hex, undefined, pick, hex === current)));
    stack.firstChild.classList.add('palette-base');
    grid.append(stack);
  }
  const standard = document.createElement('div');
  standard.className = 'palette-standard';
  for (const hex of STANDARD) standard.append(swatch(hex, undefined, pick, hex === current));
  popover.append(auto, heading('Theme Colors'), grid, heading('Standard Colors'), standard);
  document.body.append(popover);
  const rect = button.getBoundingClientRect();
  const width = popover.offsetWidth;
  popover.style.left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left)) + 'px';
  const below = rect.bottom + 6, height = popover.offsetHeight;
  popover.style.top = (below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 6) : below) + 'px';
  button.setAttribute('aria-expanded', 'true');
  open = { popover, button };
  popover.querySelector('[aria-current], .palette-auto').focus();
}
function enhance(input) {
  if (input.dataset.palette) return;
  input.dataset.palette = '1';
  input.classList.add('color-native');
  input.tabIndex = -1;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch-button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', input.getAttribute('aria-label') || 'Colour');
  button.title = input.getAttribute('aria-label') || 'Colour';
  const chip = document.createElement('span');
  chip.className = 'swatch-chip';
  button.append(chip, Object.assign(document.createElement('span'), { className: 'swatch-caret', textContent: '▾' }));
  const paint = () => { chip.style.background = input.value; button.disabled = input.disabled; };
  // Code that sets input.value directly does not fire an event, so the swatch follows the property itself.
  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(input, 'value', { get() { return native.get.call(this); }, set(value) { native.set.call(this, value); paint(); } });
  input.addEventListener('input', paint);
  new MutationObserver(paint).observe(input, { attributes: true, attributeFilter: ['disabled'] });
  button.onclick = event => { event.preventDefault(); open?.button === button ? closePalette() : show(input, button); };
  input.after(button);
  paint();
}
document.addEventListener('pointerdown', event => { if (open && !open.popover.contains(event.target) && !open.button.contains(event.target)) closePalette(); }, true);
document.addEventListener('keydown', event => { if (event.key === 'Escape' && open) { event.stopPropagation(); closePalette(); } }, true);
window.addEventListener('resize', closePalette);
const scan = root => root.querySelectorAll?.('input[type="color"]').forEach(enhance);
scan(document);
new MutationObserver(records => {
  for (const record of records) for (const node of record.addedNodes) {
    if (node.nodeType !== 1) continue;
    if (node.matches('input[type="color"]')) enhance(node); else scan(node);
  }
}).observe(document.body, { childList: true, subtree: true });
