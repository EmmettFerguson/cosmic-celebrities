// Graphs inside articles.
//   ```chart   → interactive Plotly chart (JSON spec, see README)
//   ```stats   → comparison stat cards, one per line: label | value | note
//   ![caption](img/x.png "Source: …")  → framed figure with caption
/* global Plotly */

// Dark-mode series colors, assigned in FIXED order: light blue, purple, medium blue,
// then two CDJ accents for charts with more than three series.
// The highlight color marks the one entity a single-series bar chart is about.
export const SERIES = ['#8FD0FF', '#A66BF0', '#3E7BEA', '#F0A050', '#3FB8AF'];
const HIGHLIGHT = '#A66BF0';
const INK = '#F2F1FA', MUTED = '#A9A6C8', GRID = '#1C1A42', AXIS = '#2A2760';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Called from the Markdown renderer for fenced code blocks.
export function renderFence(code, lang) {
  if (lang === 'chart') return `<figure class="chart" data-spec="${esc(code)}"></figure>`;
  if (lang === 'stats') {
    const cards = code.trim().split('\n').filter(Boolean).map(line => {
      const [label = '', value = '', note = ''] = line.split('|').map(s => s.trim());
      return `<div class="stat"><span class="stat-value">${esc(value)}</span>` +
        `<span class="stat-label">${esc(label)}</span>${note ? `<span class="stat-note">${esc(note)}</span>` : ''}</div>`;
    }).join('');
    return `<div class="stats">${cards}</div>`;
  }
  return false; // fall back to normal code rendering
}

// Images alone in a paragraph become captioned figures.
export function upgradeFigures(root) {
  root.querySelectorAll('p > img:only-child').forEach(img => {
    const p = img.parentElement;
    if (p.textContent.trim()) return;
    const fig = document.createElement('figure');
    fig.className = 'figure';
    const cap = document.createElement('figcaption');
    cap.innerHTML = `<span class="fig-title">${esc(img.alt)}</span>` + (img.title ? `<span class="fig-source">${esc(img.title)}</span>` : '');
    img.loading = 'lazy';
    img.removeAttribute('title');
    fig.append(img, cap);
    p.replaceWith(fig);
  });
}

export async function renderCharts(root) {
  for (const fig of root.querySelectorAll('figure.chart[data-spec]')) {
    let spec;
    try { spec = JSON.parse(fig.dataset.spec); }
    catch (e) { fig.innerHTML = `<p class="chart-error">Chart spec is not valid JSON: ${esc(e.message)}</p>`; continue; }
    try { await drawChart(fig, spec); }
    catch (e) { fig.innerHTML = `<p class="chart-error">Could not draw chart: ${esc(e.message)}</p>`; }
  }
}

const truthy = v => v === true || /^(true|yes|y|1)$/i.test(String(v ?? '').trim());
const fmt = n => +n.toPrecision(4);

async function drawChart(fig, spec) {
  let rows = spec.rows ?? parseCSV(await (await fetchOk(spec.data)).text());
  if (spec.filter) rows = rows.filter(r => Object.entries(spec.filter).every(([k, v]) => String(r[k]) === String(v)));
  const type = spec.type || 'bar';
  const hist = type === 'histogram';
  const horizontal = type === 'barh';
  const isBar = type === 'bar' || horizontal;
  const palette = spec.colors || SERIES;
  const unit = spec.unit ? ' ' + spec.unit : '';

  // One series = one color: either one per column listed in y (or values, for histograms),
  // or one per distinct value of the "color" column.
  const cols = [].concat(hist ? spec.values : spec.y);
  let series;
  if (spec.color) {
    const groups = new Map();
    for (const r of rows) {
      const g = String(r[spec.color]);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(r);
    }
    series = (spec.order || [...groups.keys()]).filter(g => groups.has(g))
      .map(g => ({ name: g, rows: groups.get(g), col: cols[0] }));
  } else series = cols.map(c => ({ name: c, rows, col: c }));
  const multi = series.length > 1;
  const extra = name => `<extra>${multi ? esc(name) : ''}</extra>`;

  // Point labels: "label" names the column; "labelSet" (list of names) or "labelIf"
  // (a True/False column) picks which points get a visible label. Hover always shows the name.
  const labelSet = spec.labelSet && new Set(spec.labelSet.map(String));
  const shown = r => labelSet ? labelSet.has(String(r[spec.label])) : spec.labelIf ? truthy(r[spec.labelIf]) : true;
  const labelText = rs => rs.map(r => shown(r) ? String(r[spec.label]) : '');
  const nameHover = spec.label ? '<b>%{customdata}</b><br>' : '';

  let traces, table;
  if (hist) {
    const nums = s => s.rows.map(r => r[s.col]).filter(v => typeof v === 'number' && isFinite(v));
    const all = series.flatMap(nums);
    if (!all.length) throw new Error('no numeric values to bin');
    const min = spec.min ?? all.reduce((a, b) => Math.min(a, b));
    const max = spec.max ?? all.reduce((a, b) => Math.max(a, b));
    const width = spec.binWidth || (max - min) / (spec.bins || 20) || 1;
    const nb = Math.max(1, Math.ceil((max - min) / width - 1e-9));
    const edges = Array.from({ length: nb + 1 }, (_, i) => min + i * width);
    const ranges = edges.slice(0, nb).map((e, i) => `${fmt(e)}–${fmt(edges[i + 1])}`);
    const counts = series.map(s => {
      const c = new Array(nb).fill(0);
      for (const v of nums(s)) if (v >= min && v <= max) c[Math.min(nb - 1, Math.floor((v - min) / width))]++;
      return c;
    });
    traces = series.map((s, i) => ({
      type: 'bar', name: s.name, x: edges.slice(0, nb).map(e => e + width / 2), y: counts[i], width,
      customdata: ranges, opacity: spec.stack === false && multi ? 0.6 : 1,
      marker: { color: palette[i % palette.length], line: { color: '#000', width: 1 } },
      hovertemplate: `%{customdata}${unit}: <b>%{y}</b>${extra(s.name)}`,
    }));
    table = { head: [spec.xlabel || 'bin', ...series.map(s => s.name)], body: ranges.map((r, b) => [r, ...counts.map(c => c[b])]) };
  } else {
    traces = series.map((s, i) => {
      const xs = s.rows.map(r => r[spec.x]), vals = s.rows.map(r => r[s.col]);
      const base = palette[i % palette.length];
      const t = {
        name: s.name,
        hovertemplate: `${nameHover}%{${horizontal ? 'y' : 'x'}}: <b>%{${horizontal ? 'x' : 'y'}}</b>${unit}${extra(s.name)}`,
      };
      if (spec.label) Object.assign(t, {
        customdata: s.rows.map(r => r[spec.label]), text: labelText(s.rows),
        textfont: { color: INK, size: 10, family: 'IBM Plex Mono, monospace' }, cliponaxis: false,
      });
      if (isBar) {
        Object.assign(t, {
          type: 'bar', orientation: horizontal ? 'h' : 'v',
          x: horizontal ? vals : xs, y: horizontal ? xs : vals,
          marker: { color: xs.map(x => (!multi && spec.highlight != null && String(x) === String(spec.highlight)) ? HIGHLIGHT : base), cornerradius: spec.stack ? 0 : 4 },
        });
        if (spec.label) Object.assign(t, { textposition: spec.stack ? 'inside' : 'outside', texttemplate: '%{text}' });
      } else {
        const mode = (type === 'scatter' ? 'markers' : 'lines+markers') + (spec.label ? '+text' : '');
        Object.assign(t, {
          type: 'scatter', mode, x: xs, y: vals,
          line: { color: base, width: 2 }, marker: { color: base, size: type === 'scatter' ? 9 : 7, line: { color: '#000', width: 1.5 } },
        });
        if (spec.label) t.textposition = spec.labelPosition || 'top center';
      }
      return t;
    });
    const head = [spec.label, spec.x, spec.color, ...(spec.color ? [cols[0]] : cols)].filter(Boolean);
    table = { head, body: rows.map(r => head.map(h => r[h])) };
  }

  const axis = (title) => ({
    title: title ? { text: title, font: { color: MUTED, size: 11 } } : undefined,
    gridcolor: GRID, linecolor: AXIS, zeroline: false, tickfont: { color: MUTED, size: 11 }, automargin: true,
  });
  const layout = {
    paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: 'IBM Plex Mono, ui-monospace, monospace', color: MUTED, size: 11 },
    margin: { l: 8, r: 12, t: multi ? 36 : 8, b: 8 },
    height: spec.height || 300,
    bargap: hist ? 0 : 0.35,
    barmode: hist ? (spec.stack === false ? 'overlay' : 'stack') : (spec.stack ? 'stack' : 'group'),
    xaxis: axis(spec.xlabel), yaxis: axis(spec.ylabel ?? (hist ? 'count' : undefined)),
    showlegend: multi,
    legend: { orientation: 'h', x: 0, y: 1.12, font: { color: INK, size: 11 } },
    hoverlabel: { bgcolor: '#07061A', bordercolor: '#8B3FE3', font: { color: INK, family: 'IBM Plex Mono, monospace', size: 12 } },
  };
  if (horizontal) { layout.yaxis.autorange = 'reversed'; layout.yaxis.showgrid = false; }
  else if (isBar || hist) layout.xaxis.showgrid = false;
  if (spec.logy) layout.yaxis.type = 'log';
  if (spec.logx) layout.xaxis.type = 'log';
  if (spec.highlightRange) highlightRanges(spec, traces, layout);

  fig.innerHTML =
    (spec.title ? `<figcaption class="chart-title">${esc(spec.title)}</figcaption>` : '') +
    `<div class="chart-plot"></div>` +
    (spec.note || spec.source ? `<p class="chart-foot">${spec.note ? esc(spec.note) + ' ' : ''}${spec.source ? 'Source: ' + esc(spec.source) : ''}</p>` : '') +
    `<details class="chart-table"><summary>Data table</summary><table><thead><tr>${table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>` +
    `<tbody>${table.body.map(r => `<tr>${r.map(v => `<td>${esc(v ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;

  await Plotly.newPlot(fig.querySelector('.chart-plot'), traces, layout, { displayModeBar: false, responsive: true });
}

// "highlightRange": { "x": [a, b], "y": [c, d], "label": "…" } (or a list of them).
// Shades the band (x only, y only, or a box when both are given) and fades every
// point or bar that falls outside all the bands. "fade": false keeps everything full color.
function highlightRanges(spec, traces, layout) {
  const ranges = [].concat(spec.highlightRange);
  const lo = r => Math.min(...r), hi = r => Math.max(...r);
  // On log axes Plotly wants shapes in data units but annotations in log10 units.
  const ax = (log, v) => log ? Math.log10(v) : v;
  layout.shapes = [];
  layout.annotations = [];
  for (const r of ranges) {
    layout.shapes.push({
      type: 'rect', layer: 'below',
      xref: r.x ? 'x' : 'paper', x0: r.x ? lo(r.x) : 0, x1: r.x ? hi(r.x) : 1,
      yref: r.y ? 'y' : 'paper', y0: r.y ? lo(r.y) : 0, y1: r.y ? hi(r.y) : 1,
      fillcolor: 'rgba(166,107,240,0.14)', line: { color: 'rgba(166,107,240,0.55)', width: 1, dash: 'dot' },
    });
    if (r.label) layout.annotations.push({
      text: esc(r.label), showarrow: false,
      xref: r.x ? 'x' : 'paper', x: r.x ? ax(spec.logx, (lo(r.x) + hi(r.x)) / 2) : 0.5,
      yref: r.y ? 'y' : 'paper', y: r.y ? ax(spec.logy, hi(r.y)) : 1, yanchor: 'bottom',
      font: { color: '#C9C3FA', size: 10, family: 'IBM Plex Mono, monospace' },
    });
  }
  if (ranges.some(r => r.label)) layout.margin.t = Math.max(layout.margin.t, 24);
  if (spec.fade === false) return;

  const within = (v, r) => !r || (typeof v === 'number' && v >= lo(r) && v <= hi(r)) || typeof v !== 'number';
  for (const t of traces) {
    const op = t.x.map((x, i) => ranges.some(r => within(x, r.x) && within(t.y[i], r.y)) ? 1 : 0.25);
    t.marker = { ...t.marker, opacity: op };
    if (t.text) t.textfont = { ...t.textfont, color: op.map(o => o === 1 ? INK : 'rgba(242,241,250,0.3)') };
  }
}

async function fetchOk(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} (${r.status})`);
  return r;
}

// Minimal CSV parser (handles quoted fields); numbers are auto-converted.
export function parseCSV(text) {
  const lines = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(v => v !== '')) lines.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(v => v !== '')) lines.push(row);
  const [head, ...body] = lines.filter(r => !String(r[0]).startsWith('#'));
  return body.map(r => Object.fromEntries(head.map((h, i) => {
    const v = (r[i] ?? '').trim();
    return [h.trim(), v !== '' && !isNaN(+v) ? +v : v];
  })));
}
