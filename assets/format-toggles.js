// Bold / Italic / Underline / Strikethrough buttons, shared by the tool options and the selected-object bar.
export function createFormatToggles({ get, set, label = 'Text style' }) {
  const wrap = document.createElement('span');
  wrap.className = 'fmt-group';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', label);
  const buttons = new Map();
  for (const [key, glyph, name] of [['bold', 'B', 'Bold'], ['italic', 'I', 'Italic'], ['underline', 'U', 'Underline'], ['strike', 'S', 'Strikethrough']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fmt-toggle fmt-' + key;
    button.textContent = glyph;
    button.title = name;
    button.setAttribute('aria-label', name);
    button.onclick = async () => { try { await set({ [key]: !get()[key] }); } finally { refresh(); } };
    buttons.set(key, button);
    wrap.append(button);
  }
  function refresh(disabled = false) {
    const state = get();
    for (const [key, button] of buttons) { button.setAttribute('aria-pressed', String(Boolean(state[key]))); button.disabled = disabled; }
  }
  refresh();
  return { element: wrap, refresh };
}
export const styleOf = ({ bold, italic }) => (bold && italic ? 'boldItalic' : bold ? 'bold' : italic ? 'italic' : 'regular');
export const flagsOf = mark => ({ bold: /bold/i.test(mark.fontStyle || ''), italic: /italic/i.test(mark.fontStyle || ''), underline: Boolean(mark.underline), strike: Boolean(mark.strike) });
