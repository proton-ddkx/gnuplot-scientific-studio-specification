// ============================================================
// GNUPlot Scientific Studio - Plot Canvas
// Renders all layers on same axes using Plotly.js
// Supports: zoom, pan, click-point info, element-click navigation
// ============================================================
import React, { useEffect, useRef, useState, useCallback } from 'react';
import Plotly from 'plotly.js-dist-min';
import { useProjectStore } from '../store/projectStore';
import type { PlotSettings, PlotLayer, Dataset, PointInfo } from '../types';

interface Props {
  plot: PlotSettings;
}

function getColData(dataset: Dataset, colId: string): (number | string | null)[] {
  const idx = dataset.columns.findIndex(c => c.id === colId);
  if (idx === -1) return [];
  return dataset.rows.map(r => r[idx]);
}

function numericOnly(vals: (number | string | null)[]): number[] {
  return vals.map(v => (typeof v === 'number' ? v : parseFloat(String(v ?? 'NaN')))).map(v => isNaN(v) ? 0 : v);
}

function buildTrace(
  layer: PlotLayer,
  dataset: Dataset,
  dark: boolean
): any {
  const xs = getColData(dataset, layer.xColId);
  const ys = getColData(dataset, layer.yColId);
  const yErrs = layer.yErrColId ? getColData(dataset, layer.yErrColId) : [];
  const zs = layer.zColId ? getColData(dataset, layer.zColId) : [];

  const xNum = numericOnly(xs);
  const yNum = numericOnly(ys);
  const yErrNum = yErrs.length ? numericOnly(yErrs) : [];
  const zNum = zs.length ? numericOnly(zs) : [];

  const { style } = layer;
  const markerColor = style.marker.color;
  const lineColor = style.line.color;

  const marker = {
    color: markerColor,
    size: style.marker.size,
    opacity: style.marker.opacity,
    symbol: style.marker.symbol,
    line: {
      color: style.marker.lineColor,
      width: style.marker.lineWidth,
    },
  };

  const lineSettings = {
    color: lineColor,
    width: style.line.width,
    dash: style.line.dash,
  };

  const errorY = yErrNum.length > 0 ? {
    type: 'data' as const,
    array: yErrNum,
    visible: style.errorBar.visible,
    color: style.errorBar.color,
    thickness: style.errorBar.width,
    width: style.errorBar.capSize,
  } : undefined;

  let trace: any = {};

  switch (layer.plotType) {
    case 'Scatter':
      trace = {
        type: 'scatter',
        mode: 'markers',
        x: xNum,
        y: yNum,
        marker,
        error_y: errorY,
        name: style.name,
      };
      break;

    case 'Line':
      trace = {
        type: 'scatter',
        mode: 'lines',
        x: xNum,
        y: yNum,
        line: lineSettings,
        name: style.name,
      };
      break;

    case 'LineScatter':
      trace = {
        type: 'scatter',
        mode: 'lines+markers',
        x: xNum,
        y: yNum,
        marker,
        line: lineSettings,
        error_y: errorY,
        name: style.name,
      };
      break;

    case 'Step':
      trace = {
        type: 'scatter',
        mode: 'lines',
        x: xNum,
        y: yNum,
        line: { ...lineSettings, shape: 'hv' },
        name: style.name,
      };
      break;

    case 'Spline':
      trace = {
        type: 'scatter',
        mode: 'lines',
        x: xNum,
        y: yNum,
        line: { ...lineSettings, shape: 'spline', smoothing: 1.3 },
        name: style.name,
      };
      break;

    case 'Area':
      trace = {
        type: 'scatter',
        mode: 'lines',
        x: xNum,
        y: yNum,
        fill: 'tozeroy',
        fillcolor: style.fillColor + Math.round(style.fillOpacity * 255).toString(16).padStart(2, '0'),
        line: lineSettings,
        name: style.name,
      };
      break;

    case 'Bar':
      trace = {
        type: 'bar',
        x: xNum,
        y: yNum,
        marker: { color: markerColor, opacity: style.marker.opacity },
        error_y: errorY,
        name: style.name,
      };
      break;

    case 'Histogram':
      trace = {
        type: 'histogram',
        x: yNum,
        marker: { color: markerColor, opacity: 0.8 },
        name: style.name,
        autobinx: true,
      };
      break;

    case 'ErrorBar':
      trace = {
        type: 'scatter',
        mode: 'markers',
        x: xNum,
        y: yNum,
        marker,
        error_y: errorY ?? {
          type: 'data' as const,
          array: new Array(yNum.length).fill(0),
          visible: false,
        },
        name: style.name,
      };
      break;

    case 'Bubble': {
      const zBubble = zNum.length > 0 ? zNum : new Array(xNum.length).fill(style.marker.size);
      const maxZ = Math.max(...zBubble, 1);
      trace = {
        type: 'scatter',
        mode: 'markers',
        x: xNum,
        y: yNum,
        marker: {
          ...marker,
          size: zBubble,
          sizemode: 'area',
          sizeref: 2 * maxZ / (40 ** 2),
          sizemin: 4,
        },
        name: style.name,
      };
      break;
    }

    case 'Polar':
      trace = {
        type: 'scatterpolar',
        r: yNum,
        theta: xNum,
        mode: 'lines+markers',
        line: lineSettings,
        marker,
        name: style.name,
      };
      break;

    case 'Radar': {
      const radarTheta = dataset.columns.filter(c => c.type === 'Y').map(c => c.name);
      trace = {
        type: 'scatterpolar',
        r: yNum.slice(0, radarTheta.length),
        theta: radarTheta.length ? radarTheta : xNum.map(String),
        fill: 'toself',
        mode: 'lines+markers',
        line: lineSettings,
        marker,
        name: style.name,
      };
      break;
    }

    case 'Heatmap':
      trace = {
        type: 'heatmap',
        x: xNum,
        y: yNum,
        z: zNum.length ? [zNum] : [yNum],
        colorscale: 'Viridis',
        name: style.name,
      };
      break;

    case 'Contour':
      trace = {
        type: 'contour',
        x: xNum,
        y: yNum,
        z: zNum.length ? [zNum] : [yNum],
        colorscale: 'Viridis',
        name: style.name,
      };
      break;

    case 'Box':
      trace = {
        type: 'box',
        y: yNum,
        name: style.name,
        marker: { color: markerColor },
        line: { color: lineColor },
        fillcolor: style.fillColor,
        boxmean: 'sd' as any,
      };
      break;

    case 'Violin':
      trace = {
        type: 'violin',
        y: yNum,
        name: style.name,
        line: { color: lineColor },
        fillcolor: markerColor,
        opacity: style.fillOpacity,
        meanline: { visible: true },
        box: { visible: true },
      };
      break;

    case 'Vector': {
      const ux = zNum.length ? zNum : new Array(xNum.length).fill(0.1);
      const vy = yErrNum.length ? yErrNum : new Array(yNum.length).fill(0.1);
      trace = {
        type: 'scatter',
        mode: 'markers',
        x: xNum,
        y: yNum,
        marker: {
          ...marker,
          symbol: 'arrow',
          angleref: 'previous',
        },
        name: style.name,
      };
      break;
    }

    case 'Waterfall':
      trace = {
        type: 'waterfall',
        x: xNum.map(String),
        y: yNum,
        name: style.name,
        connector: { line: { color: lineColor } },
        increasing: { marker: { color: '#34d399' } },
        decreasing: { marker: { color: '#f87171' } },
      };
      break;

    case 'Candlestick': {
      const openArr = yNum;
      const closeArr = zNum.length ? zNum : yNum.map(v => v * 1.01);
      const highArr = closeArr.map((v, i) => Math.max(v, openArr[i]) * 1.02);
      const lowArr = openArr.map((v, i) => Math.min(v, closeArr[i]) * 0.98);
      trace = {
        type: 'candlestick',
        x: xNum.map(String),
        open: openArr,
        high: highArr,
        low: lowArr,
        close: closeArr,
        name: style.name,
      };
      break;
    }

    case '3DScatter':
      trace = {
        type: 'scatter3d',
        mode: 'markers',
        x: xNum,
        y: yNum,
        z: zNum.length ? zNum : new Array(xNum.length).fill(0),
        marker: { color: markerColor, size: style.marker.size / 2, opacity: style.marker.opacity },
        name: style.name,
      };
      break;

    case '3DSurface': {
      // Create a grid surface
      const n = Math.floor(Math.sqrt(xNum.length));
      const gridZ: number[][] = [];
      for (let i = 0; i < n; i++) {
        gridZ.push(zNum.slice(i * n, (i + 1) * n));
      }
      trace = {
        type: 'surface',
        x: xNum.slice(0, n),
        y: yNum.slice(0, n),
        z: gridZ.length ? gridZ : [zNum],
        colorscale: 'Viridis',
        name: style.name,
      };
      break;
    }

    case '3DMesh':
      trace = {
        type: 'mesh3d',
        x: xNum,
        y: yNum,
        z: zNum.length ? zNum : new Array(xNum.length).fill(0),
        color: markerColor,
        opacity: style.fillOpacity,
        name: style.name,
      };
      break;

    case '3DHeatmap':
    case '3DContour':
    case 'ParametricSurface': {
      const u = Array.from({ length: 30 }, (_, i) => i / 29 * 2 * Math.PI);
      const v = Array.from({ length: 30 }, (_, j) => j / 29 * Math.PI);
      const pX = u.map(ui2 => v.map(vi => Math.sin(vi) * Math.cos(ui2)));
      const pY = u.map(ui2 => v.map(vi => Math.sin(vi) * Math.sin(ui2)));
      const pZ = u.map(() => v.map(vi => Math.cos(vi)));
      trace = {
        type: 'surface',
        x: pX,
        y: pY,
        z: pZ,
        colorscale: 'Viridis',
        name: style.name,
      };
      break;
    }

    default:
      trace = {
        type: 'scatter',
        mode: 'lines+markers',
        x: xNum,
        y: yNum,
        marker,
        line: lineSettings,
        name: style.name,
      };
  }

  return trace;
}

function buildFitTrace(fit: any, _dark: boolean): any | null {
  if (!fit.result?.fittedX?.length) return null;
  return {
    type: 'scatter',
    mode: 'lines',
    x: fit.result.fittedX,
    y: fit.result.fittedY,
    line: {
      color: fit.style.color,
      width: fit.style.width,
      dash: fit.style.dash,
    },
    name: fit.label || `Fit (R²=${fit.result.rSquared.toFixed(4)})`,
    hovertemplate: `<b>${fit.label || 'Fit'}</b><br>x=%{x:.4f}<br>y=%{y:.4f}<extra></extra>`,
  };
}

export const PlotCanvas: React.FC<Props> = ({ plot }) => {
  const plotDivRef = useRef<HTMLDivElement>(null);
  const { project, ui, setUI } = useProjectStore();
  const [currentPointIdx, setCurrentPointIdx] = useState<number>(-1);
  const [pointInfo, setPointInfo] = useState<PointInfo | null>(null);
  const dark = ui.darkMode;

  const buildLayout = useCallback((): any => {
    const ax = plot.axes;
    const isPolar = plot.layers.some(l => ['Polar', 'Radar'].includes(l.plotType));
    const is3D = plot.layers.some(l => ['3DScatter', '3DSurface', '3DMesh', '3DHeatmap', '3DContour', 'ParametricSurface'].includes(l.plotType));

    const paperBg = dark ? '#0f172a' : '#f8fafc';
    const plotBg = dark ? '#1e293b' : '#ffffff';
    const fontColor = dark ? '#e2e8f0' : '#1e293b';
    const gridColor = dark ? '#334155' : '#e2e8f0';
    const axisColor = dark ? '#64748b' : '#94a3b8';
    const zerolineColor = dark ? '#475569' : '#cbd5e1';

    const AXIS_SCALE_MAP: Record<string, string> = {
      linear: 'linear', log: 'log', ln: 'log',
      datetime: 'date', probability: 'linear', reciprocal: 'linear',
    };

    const commonAxis = (settings: typeof ax.x): any => ({
      title: { text: settings.label, font: { color: fontColor, size: settings.labelFont.size, family: settings.labelFont.family } },
      type: AXIS_SCALE_MAP[settings.scale] ?? 'linear',
      range: (settings.min !== 'auto' || settings.max !== 'auto') ? [
        settings.min === 'auto' ? undefined : settings.min,
        settings.max === 'auto' ? undefined : settings.max,
      ] : undefined,
      color: fontColor,
      gridcolor: settings.gridVisible ? gridColor : 'rgba(0,0,0,0)',
      gridwidth: settings.gridWidth,
      showgrid: settings.gridVisible,
      showline: settings.visible,
      linecolor: axisColor,
      linewidth: settings.lineWidth,
      zeroline: settings.zeroLine,
      zerolinecolor: zerolineColor,
      tickfont: { color: fontColor, size: settings.tickFont.size, family: settings.tickFont.family },
      tickformat: settings.tickFormat || undefined,
      tickangle: settings.tickAngle,
      ticks: settings.majorTicks.direction === 'in' ? 'inside' : settings.majorTicks.direction === 'out' ? 'outside' : 'inside',
      nticks: settings.majorTicks.count,
      ticklen: settings.majorTicks.length,
      tickwidth: settings.majorTicks.width,
      tickcolor: axisColor,
      mirror: settings.mirrorAxis ? 'allticks' : false,
      minor: {
        showgrid: settings.minorGridVisible,
        gridcolor: settings.minorGridColor,
        gridwidth: settings.minorGridWidth,
        ticks: settings.minorTicks.direction === 'in' ? 'inside' : 'outside',
        ticklen: settings.minorTicks.length,
        nticks: settings.minorTicks.count,
      },
    });

    const layout: any = {
      title: {
        text: plot.title,
        font: {
          size: plot.titleFont.size,
          color: fontColor,
          family: plot.titleFont.family,
        },
      },
      paper_bgcolor: paperBg,
      plot_bgcolor: plotBg,
      font: { color: fontColor, family: 'Arial, sans-serif' },
      margin: { t: plot.margin.top, b: plot.margin.bottom, l: plot.margin.left, r: plot.margin.right },
      showlegend: plot.legend.visible,
      legend: {
        bgcolor: dark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.9)',
        bordercolor: dark ? '#475569' : '#e2e8f0',
        borderwidth: plot.legend.borderWidth,
        font: { color: fontColor, size: plot.legend.font.size },
        orientation: plot.legend.orientation === 'horizontal' ? 'h' : 'v',
        x: ['topright', 'bottomright'].includes(plot.legend.position) ? 1 : 0,
        y: ['topright', 'topleft'].includes(plot.legend.position) ? 1 : 0,
        xanchor: ['topright', 'bottomright'].includes(plot.legend.position) ? 'right' : 'left',
        yanchor: ['topright', 'topleft'].includes(plot.legend.position) ? 'top' : 'bottom',
      },
      hovermode: 'closest',
      dragmode: 'pan',
      autosize: true,
    };

    if (isPolar) {
      layout.polar = {
        bgcolor: plotBg,
        radialaxis: { color: fontColor, gridcolor: gridColor },
        angularaxis: { color: fontColor, gridcolor: gridColor },
      };
    } else if (is3D) {
      layout.scene = {
        xaxis: commonAxis(ax.x),
        yaxis: commonAxis(ax.y),
        zaxis: ax.z ? commonAxis(ax.z) : commonAxis(ax.y),
        bgcolor: plotBg,
      };
    } else {
      layout.xaxis = commonAxis(ax.x);
      layout.yaxis = commonAxis(ax.y);
      if (ax.xTop) {
        layout.xaxis2 = { ...commonAxis(ax.x2), overlaying: 'x', side: 'top' };
      }
      if (ax.yRight) {
        layout.yaxis2 = { ...commonAxis(ax.y2), overlaying: 'y', side: 'right' };
      }
    }

    return layout;
  }, [plot, dark]);

  const buildTraces = useCallback((): any[] => {
    const traces: any[] = [];

    plot.layers.forEach(layer => {
      if (!layer.style.visible) return;
      const dataset = project.datasets.find(d => d.id === layer.datasetId);
      if (!dataset) return;
      const trace = buildTrace(layer, dataset, dark);
      traces.push({ ...trace, _layerId: layer.id });
    });

    // Fit curves
    project.fits.forEach(fit => {
      if (!fit.visible) return;
      const fitTrace = buildFitTrace(fit, dark);
      if (fitTrace) traces.push(fitTrace);
    });

    // Selected fit points highlight
    if (ui.fitSelectedIndices.length > 0 && ui.selectedLayerId) {
      const layer = plot.layers.find(l => l.id === ui.selectedLayerId);
      if (layer) {
        const ds = project.datasets.find(d => d.id === layer.datasetId);
        if (ds) {
          const xs = numericOnly(getColData(ds, layer.xColId));
          const ys = numericOnly(getColData(ds, layer.yColId));
          const selX = ui.fitSelectedIndices.map(i => xs[i]).filter(v => v !== undefined);
          const selY = ui.fitSelectedIndices.map(i => ys[i]).filter(v => v !== undefined);
          if (selX.length > 0) {
            traces.push({
              type: 'scatter',
              mode: 'markers',
              x: selX,
              y: selY,
              marker: {
                color: 'rgba(255, 200, 0, 0.8)',
                size: 14,
                symbol: 'circle-open',
                line: { color: '#fbbf24', width: 2 },
              },
              name: 'Fit Selection',
              showlegend: false,
              hoverinfo: 'skip',
            });
          }
        }
      }
    }

    return traces;
  }, [plot, project, dark, ui.fitSelectedIndices, ui.selectedLayerId]);

  const renderPlot = useCallback(() => {
    if (!plotDivRef.current) return;
    const traces = buildTraces();
    const layout = buildLayout();
    const config = {
      responsive: true,
      displayModeBar: true,
      scrollZoom: true,
      displaylogo: false,
      toImageButtonOptions: {
        format: 'png' as const,
        filename: plot.title || 'plot',
        height: 1200,
        width: 1600,
        scale: 2,
      },
    };

    Plotly.react(plotDivRef.current as any, traces, layout, config);
  }, [buildTraces, buildLayout, plot.title]);

  useEffect(() => {
    renderPlot();
  }, [renderPlot]);

  // Click handler for point info
  useEffect(() => {
    if (!plotDivRef.current) return;

    const handlePlotClick = (data: any) => {
      if (!data?.points?.length) {
        setPointInfo(null);
        setCurrentPointIdx(-1);
        return;
      }
      const pt = data.points[0];
      const curveIdx = pt.curveNumber;
      const visibleLayers = plot.layers.filter(l => l.style.visible);
      const layer = visibleLayers[curveIdx];
      if (!layer) return;

      const ds = project.datasets.find(d => d.id === layer.datasetId);
      if (!ds) return;

      const rowIdx = pt.pointIndex;
      const yColIdx = ds.columns.findIndex(c => c.id === layer.yColId);

      const info: PointInfo = {
        datasetId: ds.id,
        layerId: layer.id,
        rowIndex: rowIdx,
        colIndex: yColIdx,
        x: pt.x,
        y: pt.y,
        datasetName: ds.name,
      };
      setPointInfo(info);
      setCurrentPointIdx(rowIdx);
      setUI({ clickedPointInfo: info, selectedLayerId: layer.id, rightTab: 'layers' });
    };

    const el = plotDivRef.current as any;
    if (el && el.on) {
      el.on('plotly_click', handlePlotClick);
    }

    return () => {
      if (el?.removeAllListeners) {
        try { el.removeAllListeners('plotly_click'); } catch {}
      }
    };
  }, [plot, project, setUI]);

  // Keyboard navigation
  useEffect(() => {
    if (currentPointIdx < 0 || !pointInfo) return;

    const handleKey = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();

      const layer = plot.layers.find(l => l.id === pointInfo.layerId);
      if (!layer) return;
      const ds = project.datasets.find(d => d.id === layer.datasetId);
      if (!ds) return;

      const maxIdx = ds.rows.length - 1;
      let newIdx = currentPointIdx;
      if (e.key === 'ArrowLeft') newIdx = Math.max(0, currentPointIdx - 1);
      if (e.key === 'ArrowRight') newIdx = Math.min(maxIdx, currentPointIdx + 1);

      if (newIdx === currentPointIdx) return;

      const xs = numericOnly(getColData(ds, layer.xColId));
      const ys = numericOnly(getColData(ds, layer.yColId));

      const newInfo: PointInfo = {
        ...pointInfo,
        rowIndex: newIdx,
        x: xs[newIdx] ?? newIdx,
        y: ys[newIdx] ?? 0,
      };
      setPointInfo(newInfo);
      setCurrentPointIdx(newIdx);
      setUI({ clickedPointInfo: newInfo });
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentPointIdx, pointInfo, plot, project, setUI]);

  return (
    <div className="relative w-full h-full" style={{ minHeight: 400 }}>
      <div
        ref={plotDivRef}
        className="w-full h-full plotly-graph-div"
        style={{ minHeight: 400 }}
      />

      {/* Point Info Overlay */}
      {pointInfo && (
        <div className={`absolute top-10 left-4 rounded border shadow-xl px-3 py-2 text-xs font-mono z-20 ${dark ? 'bg-slate-800/95 border-slate-600 text-slate-200' : 'bg-white/95 border-gray-200 text-gray-800'}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-blue-400">Point Info</span>
            <button
              onClick={() => { setPointInfo(null); setCurrentPointIdx(-1); }}
              className="ml-auto text-slate-400 hover:text-red-400 pl-4"
            >✕</button>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
            <span className="text-slate-400">Dataset:</span>
            <span>{pointInfo.datasetName}</span>
            <span className="text-slate-400">Row #:</span>
            <span>{pointInfo.rowIndex + 1}</span>
            <span className="text-slate-400">X:</span>
            <span className="text-green-400">{typeof pointInfo.x === 'number' ? pointInfo.x.toPrecision(6) : pointInfo.x}</span>
            <span className="text-slate-400">Y:</span>
            <span className="text-yellow-400">{typeof pointInfo.y === 'number' ? pointInfo.y.toPrecision(6) : pointInfo.y}</span>
          </div>
          <div className={`mt-1 pt-1 border-t text-[10px] ${dark ? 'border-slate-700 text-slate-500' : 'border-gray-200 text-gray-400'}`}>
            ← → Arrow keys to navigate
          </div>
        </div>
      )}
    </div>
  );
};
