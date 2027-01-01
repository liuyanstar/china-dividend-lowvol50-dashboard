// v=20270101e — 更糙的示意路径 + 归一化价格线

const PERIOD_LABEL = {
  '6m': '6个月', '1y': '1年', '3y': '3年',
  '5y': '5年', '10y': '10年', 'all': '全部'
};

const INDICES = [
  { id: 'h30269', name: '中证红利低波', code: 'H30269', sample: 50, pe: 9.3, pb: 0.89, dy: 4.20, pePct: 92, pbPct: 55, dyPct: 35, note: '中证全市场 · 股息率加权 · 年调', source: '公开截面（理杏仁等）', proxy: false },
  { id: '930955', name: '红利低波100', code: '930955', sample: 100, pe: 10.2, pb: 0.90, dy: 4.51, pePct: 70, pbPct: 48, dyPct: 40, note: '中证 · 股息率/波动率加权 · 季调', source: '公开截面', proxy: false },
  { id: '930740', name: '沪深300红利低波', code: '930740', sample: 50, pe: 8.6, pb: 0.92, dy: 4.10, pePct: 55, pbPct: 42, dyPct: 45, note: '沪深300内高息低波 · 半年调', source: '公开截面近似', proxy: false },
  { id: '931848', name: '中证800红利低波', code: '931848', sample: 100, pe: 9.0, pb: 0.95, dy: 4.00, pePct: 60, pbPct: 50, dyPct: 42, note: '中证800内高息低波 · 半年调', source: '公开截面近似', proxy: false },
  { id: '932422', name: 'A500红利低波', code: '932422', sample: 50, pe: 9.5, pb: 1.05, dy: 4.40, pePct: 48, pbPct: 40, dyPct: 50, note: '中证A500内高息低波 · 半年调', source: '公开截面近似', proxy: false },
  { id: '931446', name: '东证红利低波', code: '931446', sample: 100, pe: 9.1, pb: 0.93, dy: 4.30, pePct: 58, pbPct: 46, dyPct: 44, note: '东证编制 · 预期股息率加权 · 半年调', source: '公开截面近似', proxy: false },
  { id: 'spcllhcp', name: '标普中国A股大盘红利低波50', code: 'SPCLLHCP / 515450', sample: 50, pe: 9.9, pb: 0.94, dy: 4.45, pePct: 75, pbPct: 52, dyPct: 38, note: '标普编制 · 大盘高息低波 · 用515450代理', source: 'ETF 515450 + 公开近似估值', proxy: true },
  { id: '000922', name: '中证红利', code: '000922', sample: 100, pe: 7.9, pb: 0.78, dy: 5.20, pePct: 40, pbPct: 25, dyPct: 70, note: '经典红利（非低波）· 对照用', source: '公开截面', proxy: false },
  { id: '000015', name: '上证红利', code: '000015', sample: 50, pe: 8.2, pb: 0.82, dy: 5.00, pePct: 45, pbPct: 30, dyPct: 65, note: '上证高股息 · 对照用', source: '公开截面近似', proxy: false },
  { id: 'h20269', name: '中证红利低波全收益', code: 'H20269', sample: 50, pe: 9.3, pb: 0.89, dy: 4.20, pePct: 92, pbPct: 55, dyPct: 35, note: 'H30269 全收益版 · 含分红再投', source: '与 H30269 同截面估值', proxy: false }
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

/** 更「行情感」的示意序列：月度步进 + 较大噪声 + 阶段性回撤 */
function buildSeries(months, seed, current) {
  const labels = [], pe = [], pb = [], dy = [], price = [];
  const end = new Date(2026, 11, 1);

  let peV = current.pe * 0.78;
  let pbV = current.pb * 0.82;
  let dyV = current.dy * 1.18;
  let px = 100;

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    labels.push(`${y}-${m}`);

    const idx = months - 1 - i;
    const t = idx / Math.max(months - 1, 1);

    // 多频噪声 + 偶发冲击，避免光滑
    const n1 = hash01(idx * 3 + seed) - 0.5;
    const n2 = hash01(idx * 7 + seed * 2) - 0.5;
    const n3 = hash01(idx * 13 + seed * 5) - 0.5;
    const shock = (hash01(idx + seed * 11) > 0.92) ? (hash01(idx + 99) - 0.5) * 2.2 : 0;

    // 估值：缓慢抬升 + 波动 + 冲击（仍锚定终点）
    const driftPe = (current.pe - peV) / Math.max(months - idx, 1);
    peV = peV + driftPe * 0.35 + n1 * 0.22 + n2 * 0.12 + shock * 0.18;
    peV = Math.max(5.5, Math.min(14, peV));

    const driftPb = (current.pb - pbV) / Math.max(months - idx, 1);
    pbV = pbV + driftPb * 0.35 + n1 * 0.018 + n3 * 0.01 + shock * 0.02;
    pbV = Math.max(0.55, Math.min(1.6, pbV));

    const driftDy = (current.dy - dyV) / Math.max(months - idx, 1);
    dyV = dyV + driftDy * 0.35 - n1 * 0.08 + n2 * 0.05 - shock * 0.06;
    dyV = Math.max(2.8, Math.min(7.2, dyV));

    // 价格：随机游走 + 与估值弱相关（PE 升时价格倾向涨）
    const ret = n1 * 0.035 + n2 * 0.025 + shock * 0.04 + (peV - current.pe) * 0.002;
    px = px * (1 + ret);
    px = Math.max(55, Math.min(180, px));

    pe.push(+peV.toFixed(2));
    pb.push(+pbV.toFixed(3));
    dy.push(+dyV.toFixed(2));
    price.push(+px.toFixed(2));
  }

  // 终点锚定当前截面估值；价格归一到 100 终点便于对比
  pe[pe.length - 1] = current.pe;
  pb[pb.length - 1] = current.pb;
  dy[dy.length - 1] = current.dy;
  const lastPx = price[price.length - 1] || 100;
  for (let i = 0; i < price.length; i++) {
    price[i] = +((price[i] / lastPx) * 100).toFixed(2);
  }

  return { labels, pe, pb, dy, price };
}

function seriesFor(index, period) {
  const months = { '6m': 6, '1y': 12, '3y': 36, '5y': 60, '10y': 120, 'all': 144 }[period] || 60;
  const seed = index.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return buildSeries(months, seed, { pe: index.pe, pb: index.pb, dy: index.dy });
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
        ${ix.proxy ? '<div class="proxy-note">估值近似 · 价格用 515450</div>' : ''}
      </article>`;
  }).join('');
  grid.querySelectorAll('.card-index').forEach(el => {
    el.addEventListener('click', () => openDetail(el.dataset.id));
  });
}

let chartInstance = null;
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
  updateChart(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeDetail() {
  document.getElementById('view-detail').classList.add('hidden');
  document.getElementById('view-home').classList.remove('hidden');
  if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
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
      <div class="metric-hint">越高通常越便宜 · 截面快照（非实时）</div>
    </div>
    <div class="card glass metric-card">
      <div class="metric-label">市盈率 PE (TTM)</div>
      <div class="metric-value">${ix.pe.toFixed(2)}</div>
      <div class="metric-sub">
        <span class="percentile">历史分位 ${ix.pePct}%</span>
        <span class="tag ${peT.cls}">${peT.text}</span>
      </div>
      <div class="metric-hint">越低通常越便宜 · 截面快照（非实时）</div>
    </div>
    <div class="card glass metric-card">
      <div class="metric-label">市净率 PB</div>
      <div class="metric-value">${ix.pb.toFixed(2)}</div>
      <div class="metric-sub">
        <span class="percentile">历史分位 ${ix.pbPct}%</span>
        <span class="tag ${pbT.cls}">${pbT.text}</span>
      </div>
      <div class="metric-hint">越低通常越便宜 · 截面快照（非实时）</div>
    </div>`;
}

function renderDetailInfo() {
  const ix = currentIndex;
  document.getElementById('detail-info').innerHTML = `
    <h3>关于 ${ix.name}</h3>
    <ul>
      <li>代码：${ix.code} · 样本约 ${ix.sample} 只</li>
      <li>${ix.note}</li>
      <li>数据来源：${ix.source}</li>
      <li><strong>曲线不是真实历史估值。</strong>PE/PB/股息率为示意路径；「价格」为归一化示意（终点=100），不是交易所 K 线。</li>
      <li>${ix.proxy ? '标普指数官方估值序列免费端几乎不可得，价格侧用 515450 概念代理。' : '若需真实序列，请用 Wind/中证导出后替换本页数据。'}</li>
    </ul>
    <p class="update-time">页面版本 2027-01-01e · 仅供学习展示</p>`;
}

function xTickMax(period) {
  if (period === '6m') return 6;
  if (period === '1y') return 8;
  if (period === '3y') return 10;
  if (period === '5y') return 12;
  return 14;
}

function updateChart(forceNew) {
  if (!currentIndex) return;
  const s = seriesFor(currentIndex, currentPeriod);
  document.getElementById('chart-period-label').textContent = '· ' + (PERIOD_LABEL[currentPeriod] || currentPeriod);
  document.getElementById('chart-note').textContent = '示意估值 + 归一化价格（非真实 K 线）';

  if (forceNew && chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  if (!chartInstance) {
    const ctx = document.getElementById('detailChart').getContext('2d');
    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: s.labels,
        datasets: [
          {
            label: '价格(归一)',
            data: s.price,
            borderColor: 'rgba(251, 191, 36, 0.95)',
            backgroundColor: 'transparent',
            tension: 0.15,
            fill: false,
            pointRadius: 0,
            pointHoverRadius: 3,
            borderWidth: 2.2,
            yAxisID: 'yPrice'
          },
          {
            label: 'PE (TTM)',
            data: s.pe,
            borderColor: 'rgba(125, 211, 252, 0.9)',
            backgroundColor: 'rgba(125, 211, 252, 0.08)',
            tension: 0.15,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 3,
            borderWidth: 1.8,
            yAxisID: 'y'
          },
          {
            label: 'PB',
            data: s.pb,
            borderColor: 'rgba(167, 139, 250, 0.9)',
            backgroundColor: 'transparent',
            tension: 0.15,
            fill: false,
            pointRadius: 0,
            pointHoverRadius: 3,
            borderWidth: 1.6,
            yAxisID: 'y1'
          },
          {
            label: '股息率 %',
            data: s.dy,
            borderColor: 'rgba(52, 211, 153, 0.9)',
            backgroundColor: 'transparent',
            tension: 0.15,
            borderDash: [5, 4],
            pointRadius: 0,
            pointHoverRadius: 3,
            borderWidth: 1.6,
            yAxisID: 'y2'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 280 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: 'rgba(245,247,250,0.85)', boxWidth: 12, padding: 12 } },
          tooltip: {
            backgroundColor: 'rgba(15,23,42,0.92)',
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1
          }
        },
        scales: {
          x: {
            ticks: {
              color: 'rgba(245,247,250,0.55)',
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: xTickMax(currentPeriod)
            },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y: {
            type: 'linear',
            position: 'left',
            title: { display: true, text: 'PE', color: 'rgba(125,211,252,0.85)' },
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            title: { display: true, text: 'PB', color: 'rgba(167,139,250,0.85)' },
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { drawOnChartArea: false }
          },
          y2: {
            type: 'linear',
            position: 'right',
            display: false,
            min: 2.5,
            max: 7.5
          },
          yPrice: {
            type: 'linear',
            position: 'right',
            display: false
          }
        }
      }
    });
    return;
  }

  chartInstance.data.labels = s.labels;
  chartInstance.data.datasets[0].data = s.price;
  chartInstance.data.datasets[1].data = s.pe;
  chartInstance.data.datasets[2].data = s.pb;
  chartInstance.data.datasets[3].data = s.dy;
  chartInstance.options.scales.x.ticks.maxTicksLimit = xTickMax(currentPeriod);
  chartInstance.update();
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
      updateChart(false);
    });
  });
});
