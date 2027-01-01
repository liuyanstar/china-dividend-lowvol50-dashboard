// v=20270101c — 演示数据，切换周期会更新曲线

const DEMO = {
  current: { dy: 4.45, pe: 9.90, pb: 0.94 },
  percentiles: {
    '6m':  { dy: 42, pe: 78, pb: 72 },
    '1y':  { dy: 28, pe: 88, pb: 85 },
    '3y':  { dy: 18, pe: 95, pb: 93 },
    '5y':  { dy: 22, pe: 92, pb: 90 },
    '10y': { dy: 35, pe: 82, pb: 80 },
    'all': { dy: 40, pe: 75, pb: 72 }
  }
};

const PERIOD_LABEL = {
  '6m': '6个月', '1y': '1年', '3y': '3年',
  '5y': '5年', '10y': '10年', 'all': '全部'
};

// 确定性伪随机，保证每次刷新同一条曲线
function hash01(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildSeries(months) {
  const labels = [];
  const pe = [];
  const pb = [];
  const dy = [];
  const end = new Date(2026, 11, 1);

  // 短周期：更高频波动；长周期：更平滑趋势
  const freq = months <= 12 ? 6.5 : months <= 36 ? 4.2 : months <= 60 ? 3.2 : 2.4;
  const ampPe = months <= 12 ? 0.85 : months <= 36 ? 0.7 : 0.55;
  const ampPb = months <= 12 ? 0.06 : months <= 36 ? 0.05 : 0.04;

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    labels.push(months <= 18 ? `${y}-${m}` : (m === '01' || m === '07' ? `${y}-${m}` : `${y}-${m}`));

    const idx = months - 1 - i;
    const t = idx / Math.max(months - 1, 1);
    const wave = Math.sin(t * Math.PI * freq) * ampPe;
    const wave2 = Math.cos(t * Math.PI * (freq * 0.7)) * ampPb;
    const noise = (hash01(idx + months * 17) - 0.5);

    // 长周期加入一个中段抬升再回落的形态，方便看出差异
    const hump = months >= 36 ? Math.sin(t * Math.PI) * 0.9 : 0;

    pe.push(+(7.0 + t * 2.5 + hump + wave + noise * 0.12).toFixed(2));
    pb.push(+(0.70 + t * 0.24 + hump * 0.06 + wave2 + noise * 0.012).toFixed(3));
    dy.push(+(5.85 - t * 1.25 - hump * 0.35 - wave * 0.28 + noise * 0.06).toFixed(2));
  }

  pe[pe.length - 1] = DEMO.current.pe;
  pb[pb.length - 1] = DEMO.current.pb;
  dy[dy.length - 1] = DEMO.current.dy;
  return { labels, pe, pb, dy };
}

const SERIES_BY_PERIOD = {
  '6m':  buildSeries(6),
  '1y':  buildSeries(12),
  '3y':  buildSeries(36),
  '5y':  buildSeries(60),
  '10y': buildSeries(120),
  'all': buildSeries(144)
};

function formatPct(v) { return v.toFixed(2) + '%'; }
function formatNum(v, digits = 2) { return v.toFixed(digits); }

function tagFor(metric, pct) {
  if (metric === 'dy') {
    if (pct >= 70) return { text: '相对便宜', cls: 'good' };
    if (pct <= 30) return { text: '相对偏贵', cls: 'bad' };
    return { text: '中性', cls: 'warn' };
  }
  if (pct >= 80) return { text: '相对偏贵', cls: 'bad' };
  if (pct <= 30) return { text: '相对便宜', cls: 'good' };
  return { text: '中性', cls: 'warn' };
}

function updateMetrics(period) {
  const c = DEMO.current;
  const p = DEMO.percentiles[period] || DEMO.percentiles['5y'];

  document.getElementById('dy-value').textContent = formatPct(c.dy);
  document.getElementById('pe-value').textContent = formatNum(c.pe);
  document.getElementById('pb-value').textContent = formatNum(c.pb);

  document.getElementById('dy-pct').textContent = `历史分位 ${p.dy}%`;
  document.getElementById('pe-pct').textContent = `历史分位 ${p.pe}%`;
  document.getElementById('pb-pct').textContent = `历史分位 ${p.pb}%`;

  const dyTag = tagFor('dy', p.dy);
  const peTag = tagFor('pe', p.pe);
  const pbTag = tagFor('pb', p.pb);

  const dyEl = document.getElementById('dy-tag');
  const peEl = document.getElementById('pe-tag');
  const pbEl = document.getElementById('pb-tag');
  dyEl.textContent = dyTag.text; dyEl.className = 'tag ' + dyTag.cls;
  peEl.textContent = peTag.text; peEl.className = 'tag ' + peTag.cls;
  pbEl.textContent = pbTag.text; pbEl.className = 'tag ' + pbTag.cls;

  const labelEl = document.getElementById('chart-period-label');
  if (labelEl) labelEl.textContent = '· ' + (PERIOD_LABEL[period] || period);
}

let chartInstance = null;

function xTickMaxTicks(period) {
  if (period === '6m') return 6;
  if (period === '1y') return 8;
  if (period === '3y') return 10;
  if (period === '5y') return 12;
  return 14;
}

function updateChart(period) {
  const s = SERIES_BY_PERIOD[period] || SERIES_BY_PERIOD['5y'];

  if (!chartInstance) {
    const ctx = document.getElementById('valuationChart').getContext('2d');
    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: s.labels,
        datasets: [
          {
            label: 'PE (TTM)',
            data: s.pe,
            borderColor: 'rgba(125, 211, 252, 0.95)',
            backgroundColor: 'rgba(125, 211, 252, 0.12)',
            tension: 0.25,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 4,
            borderWidth: 2,
            yAxisID: 'y'
          },
          {
            label: 'PB (LF)',
            data: s.pb,
            borderColor: 'rgba(167, 139, 250, 0.95)',
            backgroundColor: 'rgba(167, 139, 250, 0.08)',
            tension: 0.25,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 4,
            borderWidth: 2,
            yAxisID: 'y1'
          },
          {
            label: '股息率 %',
            data: s.dy,
            borderColor: 'rgba(52, 211, 153, 0.95)',
            backgroundColor: 'transparent',
            tension: 0.25,
            borderDash: [5, 4],
            pointRadius: 0,
            pointHoverRadius: 4,
            borderWidth: 2,
            yAxisID: 'y2'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 350 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: 'rgba(245,247,250,0.8)', boxWidth: 12, padding: 16 }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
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
              maxTicksLimit: xTickMaxTicks(period)
            },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y: {
            type: 'linear',
            position: 'left',
            title: { display: true, text: 'PE', color: 'rgba(125,211,252,0.8)' },
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { color: 'rgba(255,255,255,0.06)' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            title: { display: true, text: 'PB', color: 'rgba(167,139,250,0.8)' },
            ticks: { color: 'rgba(245,247,250,0.55)' },
            grid: { drawOnChartArea: false }
          },
          y2: {
            type: 'linear',
            position: 'right',
            display: false,
            min: 3,
            max: 7
          }
        }
      }
    });
    return;
  }

  chartInstance.data.labels = s.labels;
  chartInstance.data.datasets[0].data = s.pe;
  chartInstance.data.datasets[1].data = s.pb;
  chartInstance.data.datasets[2].data = s.dy;
  chartInstance.options.scales.x.ticks.maxTicksLimit = xTickMaxTicks(period);
  chartInstance.update();
}

function setPeriod(period) {
  document.querySelectorAll('.period-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.period === period);
  });
  updateMetrics(period);
  updateChart(period);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => setPeriod(btn.dataset.period));
  });
  setPeriod('5y');
});
