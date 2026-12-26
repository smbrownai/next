{
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  /* ---- Themes: the palettes from the app's ColorTheme.swift ----
     background, text, accent, comment, keyword, string, number */
  const PALETTES = {
    novel:    ['DFDBC3', '4D2F2D', '933A21', '686045', '6D337A', '38602C', '7E3A14'],
    man:      ['FEF49C', '000000', '74510A', '5B5A32', '5C2775', '305B26', '82412B'],
    homebrew: ['000000', '28FE14', '9DF780', '75B86B', 'C2F680', 'B9F588', 'FFCC66'],
    pro:      ['000000', 'F4F4F4', 'A8C7FA', '9EA6AD', 'D4B3FF', 'A6D995', 'EBCB8B'],
    ocean:    ['2B66C9', 'FFFFFF', 'FFF0A5', 'DEE9FF', 'FFF0A5', 'C9F7CB', 'FFE1BF'],
    sands:    ['8E3527', 'D7C9A7', 'E6C72B', 'EDC2B5', 'FFE5AE', 'E7E4B6', 'FFCAB2'],
    grass:    ['13773D', 'FFF0A5', 'FFB03B', 'BCE9BA', 'FFF8E0', 'FFE1CE', 'FFE4A2']
  };
  const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
  const lum = c => c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  // Like the app: nudge a color toward black or white until it reads.
  const readable = (c, bg, end) => {
    for (let t = 0; t <= 1; t += .02) { const m = mix(c, end, t); if (contrast(m, bg) >= 4.5) return m; }
    return end;
  };
  const css = c => `rgb(${c.join(' ')})`;
  const NAMES = ['--bg', '--ink', '--dim', '--chrome', '--active', '--rule', '--field', '--accent', '--head', '--keyword', '--string', '--number', '--del', '--main-bg', '--main-ink'];
  const system = matchMedia('(prefers-color-scheme: dark)');

  function applyTheme(name) {
    NAMES.forEach(n => root.style.removeProperty(n));
    root.style.colorScheme = '';
    const p = PALETTES[name]?.map(rgb);
    const look = p ? (lum(p[0]) > .3 ? 'light' : 'dark') : name === 'system' ? (system.matches ? 'dark' : 'light') : name;
    root.dataset.look = look;
    if (p) {
      const [bg, ink, accent, comment, keyword, string, number] = p;
      const end = lum(ink) > lum(bg) ? [255, 255, 255] : [0, 0, 0];
      // Midtone grounds (Ocean, Grass) need a fainter tint for text to stay legible on it.
      let tint = .14;
      while (tint > .03 && contrast(end, mix(bg, ink, tint)) < 4.6) tint -= .01;
      const active = mix(bg, ink, tint), chrome = mix(bg, ink, Math.min(tint, .065));
      const text = readable(ink, active, end);
      const set = {
        '--bg': bg, '--ink': text, '--dim': readable(comment, active, end), '--chrome': chrome, '--active': active,
        '--rule': mix(bg, ink, .23), '--field': mix(bg, ink, .018), '--accent': readable(accent, chrome, end),
        '--head': readable(accent, chrome, end), '--keyword': readable(keyword, chrome, end), '--string': readable(string, active, end),
        '--number': readable(number, chrome, end), '--del': readable(number, active, end), '--main-bg': text, '--main-ink': bg
      };
      for (const k in set) root.style.setProperty(k, css(set[k]));
    }
    $('macshot').src = `assets/mac-${p ? name : look}.jpg`;
  }
  const theme = $('theme');
  const saved = store.get('pt-theme');
  if (saved && [...theme.options].some(o => o.value === saved)) theme.value = saved;
  applyTheme(theme.value);
  theme.addEventListener('change', () => { applyTheme(theme.value); store.set('pt-theme', theme.value); });
  system.addEventListener('change', () => { if (theme.value === 'system') applyTheme('system'); });

  /* ---- file-types.csv ---- */
  const CSV = `type,extensions,also
Plain Text,txt env,
Markdown,md markdown mdown mkd,Preview
CSV,csv,Table preview
TSV,tsv,Table preview
JSON,json geojson ipynb,Format
JSON Lines,jsonl ndjson,Validate
YAML,yaml yml,
TOML,toml,
INI,ini cfg,
XML,xml plist svg xsd xsl,
Log,log,
Diff/Patch,diff patch,
HTML,html htm,Preview
CSS,css,
JavaScript,js mjs cjs,
TypeScript,ts mts cts,
JSX and TSX,jsx tsx,
Python,py pyw pyi,
Shell,sh bash zsh ksh,
SQL,sql,
Swift,swift,
Documents,docx pdf rtf,Text only`;
  const [head, ...rows] = CSV.split('\n').map(l => l.split(','));
  const cell = (tag, t) => { const e = document.createElement(tag); e.textContent = t; return e; };
  const table = document.createElement('table');
  const line = (tag, cells) => { const tr = document.createElement('tr'); tr.append(...cells.map(c => cell(tag, c))); return tr; };
  const thead = table.createTHead(), tbody = table.createTBody();
  thead.append(line('th', head)); tbody.append(...rows.map(r => line('td', r)));
  $('typetable').append(table);
  $('typecsv').textContent = CSV;
  const view = source => {
    $('typetable').hidden = source; $('typecsv').hidden = !source;
    $('v-table').setAttribute('aria-pressed', !source); $('v-csv').setAttribute('aria-pressed', source);
  };
  $('v-table').onclick = () => view(false);
  $('v-csv').onclick = () => view(true);

  /* ---- scratch.txt ---- */
  const words = t => (t.match(/\S+/g) || []).length;
  const tally = (l, t) => `${l.toLocaleString()} lines · ${words(t).toLocaleString()} words · ${[...t].length.toLocaleString()} characters`;
  const pad = $('pad'), kept = store.get('pt-scratch');
  if (kept !== null) pad.value = kept;
  const count = () => { $('scratchcount').textContent = tally(pad.value.split('\n').length, pad.value); };
  pad.addEventListener('input', () => { store.set('pt-scratch', pad.value); count(); });
  count();

  /* ---- Copy buttons ---- */
  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.nextElementSibling.textContent); b.textContent = 'Copied'; }
    catch { b.textContent = 'Select and copy'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 1800);
  }));

  /* ---- Current tab ---- */
  const tabs = [...document.querySelectorAll('.tabs a')];
  const spy = new IntersectionObserver(entries => {
    for (const e of entries) {
      const tab = tabs.find(t => t.hash === '#' + e.target.id);
      if (e.isIntersecting) {
        tab.setAttribute('aria-current', 'true');
        tab.closest('nav').scrollTo({ left: tab.offsetLeft - 24 });
      } else tab.removeAttribute('aria-current');
    }
  }, { rootMargin: '-35% 0px -64% 0px' });
  tabs.forEach(t => spy.observe(document.querySelector(t.hash)));

  /* ---- Status bar: this page, counted ---- */
  const body = document.querySelector('main').innerText;
  $('count').textContent = tally(body.split('\n').length, body);
}
