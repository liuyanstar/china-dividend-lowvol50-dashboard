// 演示数据：基于公开报道的近似水平，仅用于界面展示
// 真实部署请替换为实际数据源

const DEMO = {
  current: {
    dy: 4.45,   // 股息率 %
    pe: 9.90,   // PE TTM
    pb: 0.94    // PB LF
  },
  // 各周期示意历史分位（0-100），越高表示当前相对该周期历史越高
  // 股息率：分位高 = 更便宜；PE/PB：分位高 = 更贵
  percentiles: {
    '6m':  { dy: 42, pe: 78, pb: 72 },
    '1y':  { dy: 28, pe: 88, pb: 85 },
    '3y':  { dy: 18, pe: 95, pb: 93 },
    '5y':  { dy: 22, pe: 92, pb: 90 },
    '10y': { dy: 35, pe: 82, pb: 80 },
    'all': { dy: 40, pe: 75, pb: 72 }
  },
  // 简易示意序列（用于图表）
  series: {
    labels: ['2022', '2023', '2024', '2025', '2026'],
    pe:  [7.2, 8.1, 9.4, 8.6, 9.9],
    pb:  [0.72, 0.81, 0.95, 0.88, 0.94],
    dy:  [5.8, 5.1, 4.6, 4.9, 4.45]
  }
};

function formatPct(v) {
  return v.toFixed(2) + '%';
}

function formatNum(v, digits = 2) {
  return v.toFixed(digits);
}

function tagFor(metric, pct) {
  // metric: 'dy' | 'pe' | 'pb'
  // 股息率：高分位更便宜；PE/PB：高分位更贵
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

function initChart() {
  const ctx = document.getElementById('valuationChart').getContext('2d');
  const s = DEMO.series;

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
          tension: 0.35,
          fill: true,
          yAxisID: 'y'
        },
        {
          label: 'PB (LF)',
          data: s.pb,
          borderColor: 'rgba(167, 139, 250, 0.95)',
          backgroundColor: 'rgba(167, 139, 250, 0.08)',
          tension: 0.35,
          fill: true,
          yAxisID: 'y1'
        },
        {
          label: '股息率 %',
          data: s.dy,
          borderColor: 'rgba(52, 211, 153, 0.95)',
          backgroundColor: 'transparent',
          tension: 0.35,
          borderDash: [5, 4],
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
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1
        }
      },
      scales: {
        x: {
          ticks: { color: 'rgba(245,247,250,0.55)' },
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
}

function bindPeriodButtons() {
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateMetrics(btn.dataset.period);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindPeriodButtons();
  updateMetrics('5y');
  initChart();
});
