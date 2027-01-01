// 演示数据：基于公开报道的近似水平，仅用于界面展示
// 真实部署请替换为实际数据源

const DEMO = {
  current: {
    dy: 4.45,
    pe: 9.90,
    pb: 0.94
  },
  percentiles: {
    '6m':  { dy: 42, pe: 78, pb: 72 },
    '1y':  { dy: 28, pe: 88, pb: 85 },
    '3y':  { dy: 18, pe: 95, pb: 93 },
    '5y':  { dy: 22, pe: 92, pb: 90 },
    '10y': { dy: 35, pe: 82, pb: 80 },
    'all': { dy: 40, pe: 75, pb: 72 }
  }
};

// 生成更密的示意时间序列（按月）
function buildSeries(months) {
  const labels = [];
  const pe = [];
  const pb = [];
  const dy = [];

  // 以 2026-12 为终点，向前推 months 个月
  const end = new Date(2026, 11, 1); // 2026-12
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    labels.push(`${y}-${m}`);

    // 简单示意：趋势 + 周期性波动（非真实行情）
    const t = (months - 1 - i) / Math.max(months - 1, 1);
    const wave = Math.sin(t * Math.PI * 3.2) * 0.55;
    const wave2 = Math.cos(t * Math.PI * 2.1) * 0.08;

    // PE 大致从偏低抬升再回落再抬升
    pe.push(+(7.1 + t * 2.6 + wave + (Math.random() - 0.5) * 0.15).toFixed(2));
    // PB
    pb.push(+(0.72 + t * 0.22 + wave2 + (Math.random() - 0.5) * 0.02).toFixed(3));
    // 股息率大致反向于估值
    dy.push(+(5.7 - t * 1.15 - wave * 0.35 + (Math.random() - 0.5) * 0.08).toFixed(2));
  }

  // 强制最后一点贴近当前演示值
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
  'all': buildSeries(144) // 约 12 年示意
};

function formatPct(v) {
  return v.toFixed(2) + '%';
}

function formatNum(v, digits = 2) {
  return v.toFixed(digits);
}

function tagFor(metric, pct) {
  if (metric === 'dy') {
    if (pct >= 70) return { text: '相对便宜', cls: 'good' };
    if (pct <= 30) return { text: '相对偏贵', cls: 'bad' };
    return { text: '中性', cls: 'warn' };
  } else {
    if (pct >= 80) return { text: '相对偏贵', cls: 'bad' };
    if (pct <= 30) return { text: '相对便宜', cls: 'good' };
    return { text: '中性', cls: 'warn' };
  }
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

  dyEl.textContent = dyTag.text;
  dyEl.className = 'tag ' + dyTag.cls;
  peEl.textContent = peTag.text;
  peEl.className = 'tag ' + peTag.cls;
  pbEl.textContent = pbTag.text;
  pbEl.className = 'tag ' + pbTag.cls;
}

let chartInstance = null;

function xTickMaxTicks(period) {
  if (period === '6m' || period === '1y') return 8;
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
            tension: 0.28,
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
            tension: 0.28,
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
            tension: 0.28,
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
  chartInstance.update('none');
}

function setPeriod(period) {
  document.querySelectorAll('.period-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.period === period);
  });
  updateMetrics(period);
  updateChart(period);
}

function bindPeriodButtons() {
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => setPeriod(btn.dataset.period));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindPeriodButtons();
  setPeriod('5y');
});
