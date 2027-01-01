// v=20270101f — 示意日 K（蜡烛）+ 估值线

const PERIOD_LABEL = {
  '6m': '6个月', '1y': '1年', '3y': '3年',
  '5y': '5年', '10y': '10年', 'all': '全部'
};

const INDICES = [
  { id: 'h30269', name: '中证红利低波', code: 'H30269', sample: 50, pe: 9.3, pb: 0.89, dy: 4.20, pePct: 92, pbPct: 55, dyPct: 35, note: '中证全市场 · 股息率加权 · 年调', source: '公开截面（理杏仁等）', proxy: false, basePrice: 11000 },
  { id: '930955', name: '红利低波100', code: '930955', sample: 100, pe: 10.2, pb: 0.90, dy: 4.51, pePct: 70, pbPct: 48, dyPct: 40, note: '中证 · 股息率/波动率加权 · 季调', source: '公开截面', proxy: false, basePrice: 12000 },
  { id: '930740', name: '沪深300红利低波', code: '930740', sample: 50, pe: 8.6, pb: 0.92, dy: 4.10, pePct: 55, pbPct: 42, dyPct: 45, note: '沪深300内高息低波 · 半年调', source: '公开截面近似', proxy: false, basePrice: 4500 },
  { id: '931848', name: '中证800红利低波', code: '931848', sample: 100, pe: 9.0, pb: 0.95, dy: 4.00, pePct: 60, pbPct: 50, dyPct: 42, note: '中证800内高息低波 · 半年调', source: '公开截面近似', proxy: false, basePrice: 3800 },
  { id: '932422', name: 'A500红利低波', code: '932422', sample: 50, pe: 9.5, pb: 1.05, dy: 4.40, pePct: 48, pbPct: 40, dyPct: 50, note: '中证A500内高息低波 · 半年调', source: '公开截面近似', proxy: false, basePrice: 4200 },
  { id: '931446', name: '东证红利低波', code: '931446', sample: 100, pe: 9.1, pb: 0.93, dy: 4.30, pePct: 58, pbPct: 46, dyPct: 44, note: '东证编制 · 预期股息率加权 · 半年调', source: '公开截面近似', proxy: false, basePrice: 5000 },
  { id: 'spcllhcp', name: '标普中国A股大盘红利低波50', code: 'SPCLLHCP / 515450', sample: 50, pe: 9.9, pb: 0.94, dy: 4.45, pePct: 75, pbPct: 52, dyPct: 38, note: '标普编制 · 用515450价位量级示意', source: 'ETF 515450 价位量级示意', proxy: true, basePrice: 1.55 },
  { id: '000922', name: '中证红利', code: '000922', sample: 100, pe: 7.9, pb: 0.78, dy: 5.20, pePct: 40, pbPct: 25, dyPct: 70, note: '经典红利（非低波）· 对照用', source: '公开截面', proxy: false, basePrice: 5500 },
  { id: '000015', name: '上证红利', code: '000015', sample: 50, pe: 8.2, pb: 0.82, dy: 5.00, pePct: 45, pbPct: 30, dyPct: 65, note: '上证高股息 · 对照用', source: '公开截面近似', proxy: false, basePrice: 3200 },
  { id: 'h20269', name: '中证红利低波全收益', code: 'H20269', sample: 50, pe: 9.3, pb: 0.89, dy: 4.20, pePct: 92, pbPct: 55, dyPct: 35, note: 'H30269 全收益版 · 含分红再投', source: '与 H30269 同截面估值', proxy: false, basePrice: 11500 }
];

function tagFor(metric, pct) {
  if (metric === 'dy') {
    if (pct >= 65) return { text: '相对便宜', cls: 'good' };
    if (pct <= 35) return { text: '相对偏贵', cls: 'bad' };
    return { text: '中性', cls: 'warn' };
  }
  if (pct >= 75) return { text: '相对偏贵', cls: 'bad' };
  if (pct <= 30) return { text: '相对便宜', cls: 'good' };
  return { text: '中性', cls: 'warn' };
}

function hash01(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function monthsOf(period) {
  return { '6m': 6, '1y': 12, '3y': 36, '5y': 60, '10y': 120, 'all': 144 }[period] || 60;
}

/** 生成示意日 K：每周约 4 根，贴近 basePrice 量级 */
function buildKline(months, seed, basePrice) {
  const bars = [];
  const end = new Date(2026, 11, 31);
  const days = Math.min(months * 21, 900); // 约交易日
  let close = basePrice * (0.82 + hash01(seed) * 0.12);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    // 跳过周末
    const wd = d.getDay();
    if (wd === 0 || wd === 6) continue;

    const n1 = hash01(i * 3 + seed) - 0.5;
    const n2 = hash01(i * 7 + seed * 2) - 0.5;
    const shock = hash01(i + seed * 11) > 0.94 ? (hash01(i + 50) - 0.5) * 0.04 : 0;
    const ret = n1 * 0.012 + n2 * 0.008 + shock;

    const open = close;
    close = open * (1 + ret);
    const range = Math.abs(ret) * basePrice * 1.8 + basePrice * 0.004 * (0.5 + hash01(i + 3));
    const high = Math.max(open, close) + range * (0.3 + hash01(i + 5) * 0.7);
    const low = Math.min(open, close) - range * (0.3 + hash01(i + 9) * 0.7);

    // 缓慢回归 basePrice 附近
    close = close * 0.997 + basePrice * 0.003;

    bars.push({
      x: d.getTime(),
      o: +open.toFixed(basePrice < 10 ? 3 : 2),
      h: +high.toFixed(basePrice < 10 ? 3 : 2),
      l: +low.toFixed(basePrice < 10 ? 3 : 2),
      c: +close.toFixed(basePrice < 10 ? 3 : 2)
    });
  }

  // 终点贴近 basePrice
  if (bars.length) {
    const last = bars[bars.length - 1];
    const scale = basePrice / last.c;
    for (const b of bars) {
      b.o = +(b.o * scale).toFixed(basePrice < 10 ? 3 : 2);
      b.h = +(b.h * scale).toFixed(basePrice < 10 ? 3 : 2);
      b.l = +(b.l * scale).toFixed(basePrice < 10 ? 3 : 2);
      b.c = +(b.c * scale).toFixed(basePrice < 10 ? 3 : 2);
    }
  }
  return bars;
}

function buildValSeries(months, seed, current) {
  const labels = [], pe = [], pb = [], dy = [];
  const end = new Date(2026, 11, 1);
  let peV = current.pe * 0.8, pbV = current.pb * 0.85, dyV = current.dy * 1.15;

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    labels.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    const idx = months - 1 - i;
    const n1 = hash01(idx * 3 + seed) - 0.5;
    const n2 = hash01(idx * 7 + seed * 2) - 0.5;
    const shock = hash01(idx + seed * 11) > 0.9 ? (hash01(idx + 99) - 0.5) * 1.5 : 0;

    peV += (current.pe - peV) * 0.08 + n1 * 0.18 + shock * 0.12;
    pbV += (current.pb - pbV) * 0.08 + n1 * 0.015 + shock * 0.015;
    dyV += (current.dy - dyV) * 0.08 - n1 * 0.06 - shock * 0.05;

    pe.push(+Math.max(5.5, Math.min(14, peV)).toFixed(2));
    pb.push(+Math.max(0.55, Math.min(1.6, pbV)).toFixed(3));
    dy.push(+Math.max(2.8, Math.min(7.2, dyV)).toFixed(2));
  }
  pe[pe.length - 1] = current.pe;
  pb[pb.length - 1] = current.pb;
  dy[dy.length - 1] = current.dy;
  return { labels, pe, pb, dy };
}

function seriesFor(index, period) {
  const m = monthsOf(period);
  const seed = index.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return {
    k: buildKline(m, seed, index.basePrice || 1000),
    v: buildValSeries(m, seed, { pe: index.pe, pb: index.pb, dy: index.dy })
  };
}

function renderHome() {
  const grid = document.getElementById('index-grid');
  grid.innerHTML = INDICES.map(ix => {
    const peT = tagFor('pe', ix.pePct);
    const dyT = tagFor('dy', ix.dyPct);
    return `
      <article class="card glass card-index" data-id="${ix.id}">
        <div class="name">${ix.name}</div>
        <div class="code">${ix.code} · ${ix.sample}只</div>
        <div class="metrics-row">
          <div><div class="m-label">PE</div><div class="m-val">${ix.pe.toFixed(1)}</div></div>
          <div><div class="m-label">PB</div><div class="m-val">${ix.pb.toFixed(2)}</div></div>
          <div><div class="m-label">股息率</div><div class="m-val">${ix.dy.toFixed(2)}%</div></div>
        </div>
        <div class="tag-row">
          <span class="tag ${peT.cls}">PE ${peT.text}</span>
          <span class="tag ${dyT.cls}">股息 ${dyT.text}</span>
          ${ix.proxy ? '<span class="tag muted">ETF代理</span>' : ''}
        </div>
        ${ix.proxy ? '<div class="proxy-note">K线价位量级参考 515450</div>' : ''}
      </article>`;
  }).join('');
  grid.querySelectorAll('.card-index').forEach(el => {
    el.addEventListener('click', () => openDetail(el.dataset.id));
  });
}

let kChart = null;
let valChart = null;
let currentIndex = null;
let currentPeriod = '5y';

function openDetail(id) {
  currentIndex = INDICES.find(x => x.id === id);
  if (!currentIndex) return;
  currentPeriod = '5y';
  document.getElementById('view-home').classList.add('hidden');
  document.getElementById('view-detail').classList.remove('hidden');
  document.getElementById('detail-title').textContent = currentIndex.name;
  document.getElementById('detail-sub').textContent =
    `${currentIndex.code} · ${currentIndex.note} · 来源：${currentIndex.source}`;
  document.querySelectorAll('#detail-periods .period-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.period === '5y');
  });
  renderDetailMetrics();
  renderDetailInfo();
  updateCharts(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeDetail() {
  document.getElementById('view-detail').classList.add('hidden');
  document.getElementById('view-home').classList.remove('hidden');
  if (kChart) { kChart.destroy(); kChart = null; }
  if (valChart) { valChart.destroy(); valChart = null; }
}

function renderDetailMetrics() {
  const ix = currentIndex;
  const peT = tagFor('pe', ix.pePct);
  const pbT = tagFor('pb', ix.pbPct);
  const dyT = tagFor('dy', ix.dyPct);
  document.getElementById('detail-metrics').innerHTML = `
    <div class="card glass metric-card">
      <div class="metric-label">股息率 (TTM)</div>
      <div class="metric-value">${ix.dy.toFixed(2)}%</div>
      <div class="metric-sub">
        <span class="percentile">历史分位 ${ix.dyPct}%</span>
        <span class="tag ${dyT.cls}">${dyT.text}</span>
      </div>
      <div class="metric-hint">截面快照 · 非实时</div>
    </div>
    <div class="card glass metric-card">
      <div class="metric-label">市盈率 PE (TTM)</div>
      <div class="metric-value">${ix.pe.toFixed(2)}</div>
      <div class="metric-sub">
        <span class="percentile">历史分位 ${ix.pePct}%</span>
        <span class="tag ${peT.cls}">${peT.text}</span>
      </div>
      <div class="metric-hint">截面快照 · 非实时</div>
    </div>
    <div class="card glass metric-card">
      <div class="metric-label">市净率 PB</div>
      <div class="metric-value">${ix.pb.toFixed(2)}</div>
      <div class="metric-sub">
        <span class="percentile">历史分位 ${ix.pbPct}%</span>
        <span class="tag ${pbT.cls}">${pbT.text}</span>
      </div>
      <div class="metric-hint">截面快照 · 非实时</div>
    </div>`;
}

function renderDetailInfo() {
  const ix = currentIndex;
  document.getElementById('detail-info').innerHTML = `
    <h3>关于 ${ix.name}</h3>
    <ul>
      <li>代码：${ix.code} · 样本约 ${ix.sample} 只</li>
      <li>${ix.note}</li>
      <li><strong>上方 K 线是示意蜡烛图</strong>，不是同花顺/交易所实盘 OHLC。${ix.proxy ? '价位量级参考 515450 约 1.55。' : ''}</li>
      <li>估值线同样为示意；正式分析请用专业终端。</li>
    </ul>
    <p class="update-time">页面版本 2027-01-01f</p>`;
}

function updateCharts(forceNew) {
  if (!currentIndex) return;
  const s = seriesFor(currentIndex, currentPeriod);
  const pl = '· ' + (PERIOD_LABEL[currentPeriod] || currentPeriod);
  document.getElementById('k-period-label').textContent = pl;
  document.getElementById('chart-period-label').textContent = pl;

  if (forceNew) {
    if (kChart) { kChart.destroy(); kChart = null; }
    if (valChart) { valChart.destroy(); valChart = null; }
  }

  // —— K 线 ——
  if (!kChart) {
    const ctx = document.getElementById('kChart').getContext('2d');
    kChart = new Chart(ctx, {
      type: 'candlestick',
      data: {
        datasets: [{
          label: '价格',
          data: s.k,
          color: {
            up: 'rgba(239, 68, 68, 0.95)',
            down: 'rgba(34, 197, 94, 0.95)',
            unchanged: 'rgba(148, 163, 184, 0.9)'
          },
          borderColor: {
            up: 'rgba(239, 68, 68, 1)',
            down: 'rgba(34, 197, 94, 1)',
            unchanged: 'rgba(148, 163, 184, 1)'
          }
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const raw = ctx.raw;
                if (!raw) return '';
                return `开 ${raw.o}  高 ${raw.h}  低 ${raw.l}  收 ${raw.c}`;
              }
            }
          }
        },
        scales: {
          x: {
            type: 'time',
            time: { unit: currentPeriod === '6m' || currentPeriod === '1y' ? 'week' : 'month' },
            ticks: { color: 'rgba(245,247,250,0.55)', maxRotation: 0 },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y: {
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { color: 'rgba(255,255,255,0.06)' }
          }
        }
      }
    });
  } else {
    kChart.data.datasets[0].data = s.k;
    kChart.options.scales.x.time.unit = currentPeriod === '6m' || currentPeriod === '1y' ? 'week' : 'month';
    kChart.update('none');
  }

  // —— 估值线 ——
  if (!valChart) {
    const ctx = document.getElementById('detailChart').getContext('2d');
    valChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: s.v.labels,
        datasets: [
          {
            label: 'PE (TTM)', data: s.v.pe,
            borderColor: 'rgba(125, 211, 252, 0.95)', backgroundColor: 'rgba(125, 211, 252, 0.1)',
            tension: 0.15, fill: true, pointRadius: 0, borderWidth: 1.8, yAxisID: 'y'
          },
          {
            label: 'PB', data: s.v.pb,
            borderColor: 'rgba(167, 139, 250, 0.95)', backgroundColor: 'transparent',
            tension: 0.15, fill: false, pointRadius: 0, borderWidth: 1.6, yAxisID: 'y1'
          },
          {
            label: '股息率 %', data: s.v.dy,
            borderColor: 'rgba(52, 211, 153, 0.95)', backgroundColor: 'transparent',
            tension: 0.15, borderDash: [5, 4], pointRadius: 0, borderWidth: 1.6, yAxisID: 'y2'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 250 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: 'rgba(245,247,250,0.85)', boxWidth: 12, padding: 12 } }
        },
        scales: {
          x: {
            ticks: { color: 'rgba(245,247,250,0.55)', maxRotation: 0, autoSkip: true, maxTicksLimit: 12 },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y: {
            position: 'left',
            title: { display: true, text: 'PE', color: 'rgba(125,211,252,0.85)' },
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y1: {
            position: 'right',
            title: { display: true, text: 'PB', color: 'rgba(167,139,250,0.85)' },
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { drawOnChartArea: false }
          },
          y2: { position: 'right', display: false, min: 2.5, max: 7.5 }
        }
      }
    });
  } else {
    valChart.data.labels = s.v.labels;
    valChart.data.datasets[0].data = s.v.pe;
    valChart.data.datasets[1].data = s.v.pb;
    valChart.data.datasets[2].data = s.v.dy;
    valChart.update();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderHome();
  document.getElementById('btn-back').addEventListener('click', closeDetail);
  document.querySelectorAll('#detail-periods .period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentPeriod = btn.dataset.period;
      document.querySelectorAll('#detail-periods .period-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.period === currentPeriod)
      );
      updateCharts(false);
    });
  });
});
