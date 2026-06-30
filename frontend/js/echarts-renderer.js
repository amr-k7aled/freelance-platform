// ============================================================
// ECHARTS RENDERER — Renders AI chart responses
// FIX #15: cache CSS variables, robust theme detection
// ============================================================
'use strict';

const CHART_COLORS = ['#3b82f6','#8b5cf6','#ec4899','#10b981','#06b6d4','#f59e0b','#ef4444','#a78bfa'];

const _chartInstances = new Map();

// FIX #15: read CSS vars once per render call (not per-chart-element)
function _getThemeColors() {
  const s = getComputedStyle(document.documentElement);
  const get = (v) => s.getPropertyValue(v).trim() || null;
  return {
    text:    get('--text')    || '#e2e8f0',
    text2:   get('--text2')   || '#94a3b8',
    border:  get('--border')  || '#2a3454',
    surface: get('--surface') || '#1a2035',
    bg2:     get('--bg2')     || '#0d1020',
  };
}

function destroyChart(id) {
  if (typeof echarts === 'undefined') return;
  const inst = _chartInstances.get(id);
  if (inst && !inst.isDisposed()) inst.dispose();
  _chartInstances.delete(id);
}

function renderChart(containerId, chartDef) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (typeof echarts === 'undefined') {
    el.innerHTML = '<p style="color:var(--text3);font-size:12px;padding:8px;">ECharts not loaded yet</p>';
    return;
  }

  destroyChart(containerId);

  const chart = echarts.init(el, null, { renderer: 'canvas' });
  _chartInstances.set(containerId, chart);

  const c = _getThemeColors();
  const { type, title, labels, data } = chartDef;

  const baseText = { color: c.text2, fontFamily: 'DM Sans, sans-serif', fontSize: 12 };
  const titleCfg = {
    text: title || '',
    left: 'center', top: 8,
    textStyle: { color: c.text, fontFamily: 'Syne, sans-serif', fontSize: 14, fontWeight: 700 },
  };

  let option;

  if (type === 'pie') {
    option = {
      backgroundColor: 'transparent',
      title: titleCfg,
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0, textStyle: baseText },
      series: [{
        type: 'pie', radius: ['35%','65%'], center: ['50%','50%'],
        data: labels.map((l, i) => ({
          name: l, value: data[i] || 0,
          itemStyle: { color: CHART_COLORS[i % CHART_COLORS.length] },
        })),
        label: { color: c.text2, fontSize: 11 },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(59,130,246,.4)' } },
        animationDuration: 800,
      }],
    };
  } else if (type === 'line' || type === 'area') {
    option = {
      backgroundColor: 'transparent',
      title: titleCfg,
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 20, bottom: 40, top: 50 },
      xAxis: {
        type: 'category', data: labels,
        axisLabel: baseText,
        axisLine: { lineStyle: { color: c.border } },
      },
      yAxis: {
        type: 'value', axisLabel: baseText,
        splitLine: { lineStyle: { color: c.border, type: 'dashed' } },
      },
      series: [{
        type: 'line', data, smooth: true,
        lineStyle: { color: CHART_COLORS[0], width: 2.5 },
        itemStyle: { color: CHART_COLORS[0] },
        areaStyle: type === 'area' ? {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(59,130,246,0.3)' },
              { offset: 1, color: 'rgba(59,130,246,0.02)' },
            ],
          },
        } : undefined,
        animationDuration: 1000,
        animationEasing: 'cubicOut',
      }],
    };
  } else {
    // bar (default)
    option = {
      backgroundColor: 'transparent',
      title: titleCfg,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 50, right: 20, bottom: 50, top: 50 },
      xAxis: {
        type: 'category', data: labels,
        axisLabel: { ...baseText, rotate: labels.length > 6 ? 30 : 0 },
        axisLine: { lineStyle: { color: c.border } },
      },
      yAxis: {
        type: 'value', axisLabel: baseText,
        splitLine: { lineStyle: { color: c.border, type: 'dashed' } },
      },
      series: [{
        type: 'bar', data,
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: CHART_COLORS[1] },
              { offset: 1, color: CHART_COLORS[0] },
            ],
          },
          borderRadius: [6, 6, 0, 0],
        },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(139,92,246,.4)' } },
        animationDuration: 800,
        animationEasing: 'elasticOut',
        animationDelay: (idx) => idx * 80,
      }],
    };
  }

  chart.setOption(option);

  // Responsive resize
  const resizeObserver = new ResizeObserver(() => chart.resize());
  resizeObserver.observe(el);
  // Store ref on element to disconnect on destroy
  el._resizeObserver = resizeObserver;
}

// Render multiple charts from AI response
function renderAICharts(charts, containerPrefix) {
  if (!charts?.length) return;
  charts.forEach((c, i) => renderChart(`${containerPrefix}-chart-${i}`, c));
}

// Build chart containers HTML
function buildChartContainers(charts, prefix) {
  if (!charts?.length) return '';
  return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;margin-top:16px;">` +
    charts.map((c, i) => `
      <div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:12px;">
        <div id="${prefix}-chart-${i}" style="height:220px;"></div>
      </div>`).join('') +
    `</div>`;
}

function destroyAllCharts() {
  _chartInstances.forEach((inst, id) => {
    const el = document.getElementById(id);
    if (el?._resizeObserver) el._resizeObserver.disconnect();
    if (!inst.isDisposed()) inst.dispose();
  });
  _chartInstances.clear();
}

window.echartsRenderer = { renderChart, renderAICharts, buildChartContainers, destroyChart, destroyAllCharts };
