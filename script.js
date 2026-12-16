(() => {
  const $ = (s) => document.querySelector(s);
  const icon = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>',
    checkPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3"/></svg>',
    caret: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    dots: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',
    zombie: '<svg viewBox="0 0 200 160" fill="none" stroke="#FEEDE1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="100" cy="42" r="26"/><circle cx="90" cy="38" r="3" fill="#FEEDE1"/><circle cx="110" cy="38" r="3" fill="#FEEDE1"/><path d="M90 54h20M100 68v50M100 80l-40 -6M100 80l40 6M100 118l-20 32M100 118l20 32"/></svg>',
    reading: '<svg viewBox="0 0 200 160" fill="none" stroke="#FEEDE1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="70" cy="40" r="22"/><path d="M70 62v40l-30 40M70 102l40 40M70 80l50 14M110 80v30h60V80z"/></svg>'
  };

  const KEY = 'todo-app-v1';
  let state = { lists: [] };
  let openId = null;
  let focusSel = null;
  const uid = () => Math.random().toString(36).slice(2, 9);
  const current = () => state.lists.find((l) => l.id === openId);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  // Data: saved changes (localStorage) win; otherwise start from data.json
  async function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.lists)) { state = s; return; } } catch (e) {}
    try {
      const res = await fetch('data.json');
      const s = await res.json();
      if (s && Array.isArray(s.lists)) state = s;
    } catch (e) { /* no data.json (or opened from disk): start empty */ }
  }

  function render() {
    const list = current();
    if (openId && !list) openId = null;
    $('#back').hidden = !list;
    $('#title').textContent = list ? list.name : 'Lists';
    $('#add').innerHTML = list ? icon.checkPlus + 'Add new to-do' : icon.plus + 'Add new list';
    const items = list ? list.todos : state.lists;
    $('#items').innerHTML = list
      ? list.todos.map((t) => `
        <div class="todo ${t.done ? 'is-done' : ''}" data-id="${t.id}">
          <input type="checkbox" class="check" aria-label="Done" ${t.done ? 'checked' : ''}>
          <input class="todo__text" value="${esc(t.text)}" placeholder="Write text" aria-label="To-do text">
          <button class="todo__del" aria-label="Delete to-do">${icon.trash}</button>
        </div>`).join('')
      : state.lists.map((l) => `
        <div class="row" data-id="${l.id}">
          <input class="row__name" value="${esc(l.name)}" aria-label="List name">
          <span aria-hidden="true">${l.todos.filter((t) => !t.done).length}</span>
          <div class="menu">
            <button class="dots" aria-label="List options" aria-expanded="false">${icon.dots}</button>
          </div>
          <button class="row__open" aria-label="Open list">${icon.caret}</button>
        </div>`).join('');
    const empty = $('#empty');
    empty.hidden = items.length > 0;
    empty.innerHTML = list
      ? `${icon.zombie}<p>Write some task or note ;)</p>`
      : `${icon.reading}<p>Start creating lists (T_T)</p>`;
    if (focusSel) { const el = $(focusSel); if (el) { el.focus(); el.select && el.select(); } focusSel = null; }
  }

  function closeMenus() { document.querySelectorAll('.menu__pop').forEach((m) => m.remove()); document.querySelectorAll('.dots').forEach((d) => d.setAttribute('aria-expanded', 'false')); }

  $('#start').addEventListener('click', async () => { $('#cover').hidden = true; $('#app').hidden = false; await load(); render(); });
  $('#back').addEventListener('click', () => { openId = null; render(); });
  $('#add').addEventListener('click', () => {
    const list = current();
    if (list) {
      const t = { id: uid(), text: '', done: false };
      list.todos.push(t); focusSel = `[data-id="${t.id}"] .todo__text`;
    } else {
      const l = { id: uid(), name: '😐 New List', todos: [] };
      state.lists.push(l); focusSel = `[data-id="${l.id}"] .row__name`;
    }
    save(); render();
  });

  $('#items').addEventListener('click', (e) => {
    const row = e.target.closest('[data-id]'); if (!row) return;
    const id = row.dataset.id;
    if (e.target.closest('.row__open')) { openId = id; render(); }
    else if (e.target.closest('.dots')) {
      const btn = e.target.closest('.dots'); const had = row.querySelector('.menu__pop');
      closeMenus(); if (had) return;
      btn.setAttribute('aria-expanded', 'true');
      btn.parentElement.insertAdjacentHTML('beforeend', `<div class="menu__pop"><button data-act="del">${icon.trash}Delete</button></div>`);
      e.stopPropagation();
    } else if (e.target.closest('[data-act="del"]')) { state.lists = state.lists.filter((l) => l.id !== id); save(); render(); }
    else if (e.target.closest('.todo__del')) { const l = current(); l.todos = l.todos.filter((t) => t.id !== id); save(); render(); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) closeMenus(); });

  $('#items').addEventListener('change', (e) => {
    if (!e.target.classList.contains('check')) return;
    const id = e.target.closest('[data-id]').dataset.id;
    current().todos.find((x) => x.id === id).done = e.target.checked; save(); render();
  });
  $('#items').addEventListener('input', (e) => {
    const row = e.target.closest('[data-id]'); if (!row) return;
    if (e.target.classList.contains('row__name')) state.lists.find((l) => l.id === row.dataset.id).name = e.target.value;
    else if (e.target.classList.contains('todo__text')) current().todos.find((t) => t.id === row.dataset.id).text = e.target.value;
    save();
  });
  $('#items').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.classList.contains('todo__text')) $('#add').click();
    else if (e.target.classList.contains('row__name')) e.target.blur();
  });
})();
