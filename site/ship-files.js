/* ship-files.js — file export/import, device-local only.
   JSON / CSV / Markdown download + upload. Nothing is sent to a server,
   D1, or anywhere else: imports live in this browser's localStorage only.
   Listen/private material does NOT belong here — Silo 2 gated door only. */
(function () {
  'use strict';
  var KEY = 'uss.files.imports.v1';
  var MAX_BYTES = 5 * 1024 * 1024;
  var DECKS = ['bridge.html','captains-chair.html','control.html','memorybox.html',
    'journey.html','music.html','crew.html','library.html','mission.html',
    'all-previous.html','chat.html','login.html','tree.html','files.html',
    'd1.html','opening.html'];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stamp() { return new Date().toISOString().slice(0, 10); }
  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    status('Downloaded ' + name + ' to this device.');
  }
  function status(msg) { var s = $('fileStatus'); if (s) s.textContent = msg; }

  function loadImports() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function saveImports(rows) {
    try { localStorage.setItem(KEY, JSON.stringify(rows)); return true; }
    catch (e) { status('Device storage full — export first, then clear local imports.'); return false; }
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    v = String(v == null ? '' : v);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function toCSV(rows, cols) {
    return [cols.join(',')].concat(rows.map(function (r) {
      return cols.map(function (c) { return csvCell(r[c]); }).join(',');
    })).join('\n') + '\n';
  }
  function parseCSV(text) {
    var rows = [], row = [], cell = '', quoted = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return [];
    var head = rows[0];
    return rows.slice(1).map(function (r) {
      var o = {}; head.forEach(function (h, j) { o[h] = r[j] == null ? '' : r[j]; }); return o;
    });
  }

  /* ---------- Export ---------- */
  function shipIndex() {
    return {
      ship: 'USS-NIMITZ-FURY', version: '2.12.22', exported: new Date().toISOString(),
      landing: 'bridge.html', decks: DECKS,
      silos: ['1 Bridge landing', '2 Listen top level gated door only: index.html#listen'],
      database: 'D1 main; this export is device-local, no server data included',
      imports_on_this_device: loadImports().length
    };
  }
  function exportAs(kind, fmt) {
    var imports = loadImports();
    if (kind === 'index') {
      var idx = shipIndex();
      if (fmt === 'json') download('uss-nimitz-fury-index-' + stamp() + '.json', JSON.stringify(idx, null, 2), 'application/json');
      else if (fmt === 'csv') download('uss-nimitz-fury-decks-' + stamp() + '.csv',
        toCSV(DECKS.map(function (d) { return { deck: d, silo: '1 Bridge' }; }), ['deck', 'silo']), 'text/csv');
      else download('uss-nimitz-fury-index-' + stamp() + '.md',
        '# USS-NIMITZ-FURY — Ship Index\n\nExported ' + idx.exported + ' · v' + idx.version +
        '\n\n## Silo 1 · Bridge (landing)\n\n' + DECKS.map(function (d) { return '- [' + d + '](' + d + ')'; }).join('\n') +
        '\n\n## Silo 2 · Listen — top level, gated\n\n- Listen door only: index.html#listen (18+ passcode gate; no Listen content in this export)\n', 'text/markdown');
    } else {
      if (!imports.length) { status('No local imports yet — import a JSON, CSV, or Markdown file first.'); return; }
      if (fmt === 'json') download('ship-imports-' + stamp() + '.json', JSON.stringify(imports, null, 2), 'application/json');
      else if (fmt === 'csv') download('ship-imports-' + stamp() + '.csv',
        toCSV(imports, ['name', 'kind', 'rows', 'bytes', 'imported_at']), 'text/csv');
      else download('ship-imports-' + stamp() + '.md',
        '# Ship Imports (this device)\n\n' + imports.map(function (r) {
          return '## ' + r.name + '\n\n- Kind: ' + r.kind + '\n- Rows: ' + r.rows +
            '\n- Bytes: ' + r.bytes + '\n- Imported: ' + r.imported_at + '\n';
        }).join('\n'), 'text/markdown');
    }
  }

  /* ---------- Import ---------- */
  function kindOf(name) {
    var ext = (name.split('.').pop() || '').toLowerCase();
    return ext === 'json' ? 'json' : ext === 'csv' ? 'csv' :
      (ext === 'md' || ext === 'markdown') ? 'markdown' : ext === 'txt' ? 'text' : 'other';
  }
  function preview(name, kind, rows, text) {
    var box = $('filePreview'); if (!box) return;
    var html = '<h3>' + esc(name) + ' — ' + esc(kind) + ', ' + rows + ' row(s)</h3>';
    html += '<pre>' + esc(text.slice(0, 4000)) + (text.length > 4000 ? '\n… (preview trimmed)' : '') + '</pre>';
    box.innerHTML = html;
  }
  function renderList() {
    var list = $('importList'); if (!list) return;
    var imports = loadImports();
    list.innerHTML = imports.length ? imports.map(function (r, i) {
      return '<li><strong>' + esc(r.name) + '</strong> — ' + esc(r.kind) + ', ' + r.rows +
        ' row(s), ' + Math.round(r.bytes / 1024) + ' KB, ' + esc(r.imported_at) +
        ' <button type="button" data-remove="' + i + '">Remove</button></li>';
    }).join('') : '<li>No imports on this device yet.</li>';
    Array.prototype.forEach.call(list.querySelectorAll('[data-remove]'), function (b) {
      b.addEventListener('click', function () {
        var rows = loadImports(); rows.splice(Number(b.getAttribute('data-remove')), 1);
        if (saveImports(rows)) { renderList(); status('Removed from this device.'); }
      });
    });
  }
  function importFile(file) {
    if (!file) return;
    if (file.size > MAX_BYTES) { status(file.name + ' is over 5 MB — not imported.'); return; }
    var kind = kindOf(file.name);
    if (kind === 'other') { status('Only JSON, CSV, Markdown, or TXT import here. MP4/MP3/WAV use the Tree file picker.'); return; }
    file.text().then(function (text) {
      var rows = 1;
      try {
        if (kind === 'json') { var v = JSON.parse(text); rows = Array.isArray(v) ? v.length : Object.keys(v).length; }
        else if (kind === 'csv') rows = parseCSV(text).length;
        else rows = text.split('\n').filter(function (l) { return l.trim(); }).length;
      } catch (e) { status(file.name + ' did not parse as ' + kind + ' — nothing imported.'); return; }
      var imports = loadImports();
      imports.push({ name: file.name, kind: kind, rows: rows, bytes: file.size,
        imported_at: new Date().toISOString(), text: text });
      if (saveImports(imports)) {
        renderList(); preview(file.name, kind, rows, text);
        status('Imported ' + file.name + ' to this device only. Nothing was sent anywhere.');
      }
    }).catch(function () { status('Could not read ' + file.name + ' on this device.'); });
  }

  function wire() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-export]'), function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-export').split(':'); exportAs(p[0], p[1]);
      });
    });
    var input = $('fileImport');
    if (input) input.addEventListener('change', function () {
      Array.prototype.forEach.call(input.files || [], importFile);
      input.value = '';
    });
    var drop = $('dropZone');
    if (drop) {
      ['dragover', 'dragenter'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
      });
      drop.addEventListener('drop', function (e) {
        Array.prototype.forEach.call((e.dataTransfer && e.dataTransfer.files) || [], importFile);
      });
    }
    var clear = $('clearImports');
    if (clear) clear.addEventListener('click', function () {
      localStorage.removeItem(KEY); renderList();
      var box = $('filePreview'); if (box) box.innerHTML = '';
      status('Local imports cleared from this device.');
    });
    var sample = $('sampleCsv');
    if (sample) sample.addEventListener('click', function () {
      download('ship-sample.csv', 'deck,silo,note\nbridge.html,1 Bridge,landing\nmemorybox.html,1 Bridge,memories\n', 'text/csv');
    });
    renderList();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
  window.ShipFiles = { exportAs: exportAs, importFile: importFile, parseCSV: parseCSV, decks: DECKS };
})();
