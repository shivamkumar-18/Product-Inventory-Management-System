const state = {};
const msg = document.querySelector('#msg');

async function api(url, method = 'GET', body) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || err.detail || 'Request failed (' + res.status + ')');
  }
  return res.status === 204 ? null : res.json();
}

function el(tag, text) { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; }

async function load() {
  for (const s of SECTIONS) state[s.path] = await api('/api/' + s.path);
  SECTIONS.forEach(render);
}

function render(s) {
  const form = document.querySelector('#form-' + s.path);
  const select = form.querySelector('select');
  if (select) {
    const chosen = select.value;
    select.replaceChildren(new Option('Select ' + s.parent.key, ''), ...state[s.parent.path].map(p => new Option(p.name, p.id)));
    select.value = chosen;
  }
  const table = document.querySelector('#table-' + s.path);
  const head = el('tr');
  [...s.fields.map(f => f[1]), ...(s.parent ? [s.parent.label] : []), 'Actions'].forEach(h => head.append(el('th', h)));
  table.replaceChildren(head);
  const query = (document.querySelector('#search-' + s.path).value || '').toLowerCase();
  state[s.path].filter(r => JSON.stringify(Object.values(r)).toLowerCase().includes(query)).forEach(row => {
    const tr = el('tr');
    if (row.quantity !== undefined && row.quantity <= 5) tr.className = 'low';
    s.fields.forEach(f => tr.append(el('td', row[f[0]])));
    if (s.parent) tr.append(el('td', row[s.parent.key].name));
    const edit = el('button', 'Edit'), del = el('button', 'Delete'), td = el('td');
    edit.onclick = () => {
      form.dataset.id = row.id;
      s.fields.forEach(f => form.elements[f[0]].value = row[f[0]]);
      if (s.parent) select.value = row[s.parent.key].id;
      form.scrollIntoView();
    };
    del.onclick = async () => {
      if (!confirm('Delete ' + row.name + '?')) return;
      try { await api('/api/' + s.path + '/' + row.id, 'DELETE'); msg.textContent = 'Deleted'; await load(); }
      catch (e) { msg.textContent = e.message; }
    };
    td.append(edit, ' ', del); tr.append(td); table.append(tr);
  });
}

SECTIONS.forEach(s => {
  const form = document.querySelector('#form-' + s.path);
  form.onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(s.fields.map(f => [f[0], form.elements[f[0]].value]));
    if (s.parent) data[s.parent.key] = { id: Number(form.querySelector('select').value) };
    const id = form.dataset.id;
    try {
      await api('/api/' + s.path + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data);
      msg.textContent = 'Saved'; form.reset(); delete form.dataset.id; await load();
    } catch (err) { msg.textContent = err.message; }
  };
  form.onreset = () => delete form.dataset.id;
  document.querySelector('#search-' + s.path).oninput = () => render(s);
});

load().catch(e => msg.textContent = e.message);
