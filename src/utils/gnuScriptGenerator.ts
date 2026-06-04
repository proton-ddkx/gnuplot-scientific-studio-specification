// ============================================================
// GNUPlot Scientific Studio - GNU Script Generator
// GUI → GNU conversion engine
// ============================================================
import type { Project, PlotSettings, PlotLayer, FitSelection, Dataset, AxisSettings } from '../types';

function getColValues(dataset: Dataset, colId: string): (number | string | null)[] {
  const colIdx = dataset.columns.findIndex(c => c.id === colId);
  if (colIdx === -1) return [];
  return dataset.rows.map(row => row[colIdx]);
}

function axisScaleToGNU(scale: string): string {
  switch (scale) {
    case 'log': return 'set logscale x\nset logscale y';
    case 'ln': return 'set logscale x\nset logscale y';
    default: return '';
  }
}

function plotTypeToGNUStyle(type: string): string {
  switch (type) {
    case 'Line': return 'lines';
    case 'Scatter': return 'points';
    case 'LineScatter': return 'linespoints';
    case 'Step': return 'steps';
    case 'Spline': return 'csplines';
    case 'Area': return 'filledcurves';
    case 'Bar': return 'boxes';
    case 'Histogram': return 'boxes';
    case 'ErrorBar': return 'yerrorbars';
    case '3DScatter': return 'points';
    case '3DSurface': return 'pm3d';
    default: return 'linespoints';
  }
}

function dashToGNUDt(dash: string): number {
  switch (dash) {
    case 'dash': return 2;
    case 'dot': return 3;
    case 'dashdot': return 4;
    default: return 1;
  }
}

function markerSymbolToGNU(symbol: string): number {
  const map: Record<string, number> = {
    'circle': 7, 'square': 5, 'diamond': 13, 'triangle-up': 9,
    'triangle-down': 11, 'cross': 1, 'x': 2, 'star': 3,
    'pentagon': 15, 'hexagon': 6,
  };
  return map[symbol] ?? 7;
}

function formatAxisGNU(axis: AxisSettings, axisKey: string): string {
  const lines: string[] = [];
  if (axis.label) lines.push(`set ${axisKey}label "${axis.label}"`);
  if (axis.scale === 'log') lines.push(`set logscale ${axisKey}`);
  if (axis.min !== 'auto' || axis.max !== 'auto') {
    const min = axis.min === 'auto' ? '*' : axis.min;
    const max = axis.max === 'auto' ? '*' : axis.max;
    lines.push(`set ${axisKey}range [${min}:${max}]`);
  }
  if (axis.gridVisible) {
    lines.push(`set grid ${axisKey}tics`);
  }
  if (axis.majorTicks.visible) {
    lines.push(`set ${axisKey}tics ${axis.majorTicks.direction === 'in' ? 'in' : axis.majorTicks.direction === 'out' ? 'out' : 'mirror'}`);
  }
  return lines.join('\n');
}

function generateLayerGNU(
  layer: PlotLayer,
  dataset: Dataset | undefined,
  layerIdx: number,
  fitData: string
): { dataBlock: string; plotCmd: string } {
  if (!dataset) return { dataBlock: '', plotCmd: '' };

  const xVals = getColValues(dataset, layer.xColId);
  const yVals = getColValues(dataset, layer.yColId);
  const yErrVals = layer.yErrColId ? getColValues(dataset, layer.yErrColId) : [];
  const zVals = layer.zColId ? getColValues(dataset, layer.zColId) : [];

  const blockName = `$layer${layerIdx}`;
  const hasYErr = yErrVals.length > 0 && layer.yErrColId;
  const has3D = ['3DScatter', '3DSurface', '3DMesh', '3DHeatmap'].includes(layer.plotType);

  let header = '';
  let rows: string[] = [];

  if (has3D) {
    header = '#x y z';
    rows = xVals.map((x, i) => `${x} ${yVals[i] ?? 0} ${zVals[i] ?? 0}`);
  } else if (hasYErr) {
    header = '#x y yerr';
    rows = xVals.map((x, i) => `${x} ${yVals[i] ?? 0} ${yErrVals[i] ?? 0}`);
  } else {
    header = '#x y';
    rows = xVals.map((x, i) => `${x} ${yVals[i] ?? 0}`);
  }

  const dataBlock = `${blockName} << EOD\n${header}\n${rows.join('\n')}\nEOD`;

  const style = layer.style;
  const gnuStyle = plotTypeToGNUStyle(layer.plotType);
  const linecolor = `"${style.line.color}"`;
  const dt = dashToGNUDt(style.line.dash);
  const pt = markerSymbolToGNU(style.marker.symbol);
  const ps = style.marker.size / 5;
  const lw = style.line.width;
  const label = layer.style.name || `Layer ${layerIdx + 1}`;

  let plotCmd = '';
  if (layer.plotType === 'Scatter') {
    plotCmd = `${blockName} using 1:2${hasYErr ? ':3 with yerrorbars' : ' with points'} lc ${linecolor} pt ${pt} ps ${ps} lw ${lw} title "${label}"`;
  } else if (layer.plotType === 'Line') {
    plotCmd = `${blockName} using 1:2 with lines lc ${linecolor} lw ${lw} dt ${dt} title "${label}"`;
  } else if (layer.plotType === 'LineScatter') {
    plotCmd = `${blockName} using 1:2${hasYErr ? ':3' : ''} with linespoints lc ${linecolor} lw ${lw} pt ${pt} ps ${ps} dt ${dt} title "${label}"`;
  } else if (layer.plotType === 'ErrorBar') {
    if (hasYErr) {
      plotCmd = `${blockName} using 1:2:3 with yerrorbars lc ${linecolor} lw ${lw} pt ${pt} ps ${ps} title "${label}"`;
    } else {
      plotCmd = `${blockName} using 1:2 with points lc ${linecolor} pt ${pt} ps ${ps} title "${label}"`;
    }
  } else if (layer.plotType === 'Area') {
    plotCmd = `${blockName} using 1:2 with filledcurves x1 lc ${linecolor} fs solid ${style.fillOpacity} title "${label}"`;
  } else if (layer.plotType === 'Bar') {
    plotCmd = `${blockName} using 1:2 with boxes lc ${linecolor} fs solid 0.7 title "${label}"`;
  } else if (layer.plotType === 'Histogram') {
    plotCmd = `${blockName} using 2 with boxes lc ${linecolor} fs solid 0.7 title "${label}"`;
  } else if (layer.plotType === 'Step') {
    plotCmd = `${blockName} using 1:2 with steps lc ${linecolor} lw ${lw} title "${label}"`;
  } else if (layer.plotType === 'Spline') {
    plotCmd = `${blockName} using 1:2 smooth csplines lc ${linecolor} lw ${lw} title "${label}"`;
  } else if (layer.plotType === '3DScatter') {
    plotCmd = `${blockName} using 1:2:3 with points lc ${linecolor} pt ${pt} ps ${ps} title "${label}"`;
  } else if (layer.plotType === '3DSurface') {
    plotCmd = `${blockName} using 1:2:3 with pm3d title "${label}"`;
  } else {
    plotCmd = `${blockName} using 1:2 with ${gnuStyle} lc ${linecolor} lw ${lw} title "${label}"`;
  }

  return { dataBlock, plotCmd };
}

export function generateGNUScript(project: Project): string {
  const lines: string[] = [];
  lines.push('# ============================================================');
  lines.push('# GNUPlot Scientific Studio - Auto-Generated Script');
  lines.push(`# Project: ${project.metadata.name}`);
  lines.push(`# Generated: ${new Date().toISOString()}`);
  lines.push('# ============================================================');
  lines.push('');

  const activePlot = project.plots.find(p => p.id === project.activePlotId) ?? project.plots[0];
  if (!activePlot) {
    lines.push('# No plot configured');
    return lines.join('\n');
  }

  lines.push(`set terminal pngcairo enhanced font "Arial,12" size ${activePlot.width},${activePlot.height}`);
  lines.push('set output "output.png"');
  lines.push('');

  // Title
  if (activePlot.title) {
    lines.push(`set title "${activePlot.title}" font "${activePlot.titleFont.family},${activePlot.titleFont.size}"`);
  }

  // Axes
  lines.push(formatAxisGNU(activePlot.axes.x, 'x'));
  lines.push(formatAxisGNU(activePlot.axes.y, 'y'));
  if (activePlot.axes.xTop) lines.push('set x2tics');
  if (activePlot.axes.yRight) lines.push('set y2tics');
  lines.push('');

  // Legend
  if (activePlot.legend.visible) {
    const pos = activePlot.legend.position === 'topright' ? 'top right' :
      activePlot.legend.position === 'topleft' ? 'top left' :
      activePlot.legend.position === 'bottomright' ? 'bottom right' :
      activePlot.legend.position === 'bottomleft' ? 'bottom left' :
      activePlot.legend.position === 'custom'
        ? `at ${activePlot.legend.x},${activePlot.legend.y}`
        : activePlot.legend.position;
    lines.push(`set key ${pos}`);
  } else {
    lines.push('set key off');
  }
  lines.push('');

  // Fit data blocks
  const fitDataBlocks: string[] = [];
  const fitCmds: string[] = [];

  project.fits.forEach((fit, i) => {
    const ds = project.datasets.find(d => d.id === fit.datasetId);
    if (!ds) return;

    const layer = activePlot.layers.find(l => l.id === fit.layerId);
    if (!layer) return;

    const xVals = getColValues(ds, layer.xColId);
    const yVals = getColValues(ds, layer.yColId);

    let selectedX: (number | string | null)[];
    let selectedY: (number | string | null)[];
    if (fit.selectedIndices.length > 0) {
      selectedX = fit.selectedIndices.map(idx => xVals[idx]);
      selectedY = fit.selectedIndices.map(idx => yVals[idx]);
    } else {
      selectedX = xVals;
      selectedY = yVals;
    }

    const blockName = `$fitdata${i}`;
    const rows = selectedX.map((x, j) => `${x} ${selectedY[j]}`);
    fitDataBlocks.push(`${blockName} << EOD\n#x y\n${rows.join('\n')}\nEOD`);

    // Fit function
    let funcExpr = '';
    const p = fit.params;
    switch (fit.fitType) {
      case 'Linear':
        funcExpr = `f${i}(x) = a${i}*x + b${i}`;
        fitCmds.push(funcExpr);
        fitCmds.push(`a${i} = 1; b${i} = 0`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via a${i},b${i}`);
        break;
      case 'Polynomial':
        const deg = fit.polynomialDegree || 2;
        const coeffs = Array.from({ length: deg + 1 }, (_, k) => `p${i}_${k}`);
        funcExpr = `f${i}(x) = ` + coeffs.map((c, k) => k === 0 ? c : `${c}*x**${k}`).join(' + ');
        fitCmds.push(funcExpr);
        fitCmds.push(coeffs.map(c => `${c} = 1`).join('; '));
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via ${coeffs.join(',')}`);
        break;
      case 'Exponential':
        fitCmds.push(`f${i}(x) = A${i}*exp(B${i}*x)`);
        fitCmds.push(`A${i} = 1; B${i} = 0.1`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via A${i},B${i}`);
        break;
      case 'Power':
        fitCmds.push(`f${i}(x) = A${i}*x**B${i}`);
        fitCmds.push(`A${i} = 1; B${i} = 1`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via A${i},B${i}`);
        break;
      case 'Gaussian':
        fitCmds.push(`f${i}(x) = A${i}*exp(-(x-mu${i})**2/(2*sigma${i}**2))`);
        fitCmds.push(`A${i} = 1; mu${i} = 0; sigma${i} = 1`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via A${i},mu${i},sigma${i}`);
        break;
      case 'Lorentz':
        fitCmds.push(`f${i}(x) = A${i}*gamma${i}**2/((x-x0_${i})**2+gamma${i}**2)`);
        fitCmds.push(`A${i} = 1; x0_${i} = 0; gamma${i} = 1`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via A${i},x0_${i},gamma${i}`);
        break;
      case 'Logarithm':
        fitCmds.push(`f${i}(x) = a${i}*log(x) + b${i}`);
        fitCmds.push(`a${i} = 1; b${i} = 0`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via a${i},b${i}`);
        break;
      case 'Logistic':
        fitCmds.push(`f${i}(x) = L${i}/(1+exp(-k${i}*(x-x0_${i})))`);
        fitCmds.push(`L${i} = 1; k${i} = 1; x0_${i} = 0`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via L${i},k${i},x0_${i}`);
        break;
      case 'Hill':
        fitCmds.push(`f${i}(x) = Vmax${i}*x**n${i}/(K${i}**n${i}+x**n${i})`);
        fitCmds.push(`Vmax${i} = 1; K${i} = 1; n${i} = 1`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via Vmax${i},K${i},n${i}`);
        break;
      case 'MichaelisMenten':
        fitCmds.push(`f${i}(x) = Vmax${i}*x/(Km${i}+x)`);
        fitCmds.push(`Vmax${i} = 1; Km${i} = 1`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via Vmax${i},Km${i}`);
        break;
      case 'UserDefined':
        if (fit.userFormula) {
          fitCmds.push(`f${i}(x) = ${fit.userFormula}`);
          const viaParams = fit.params.map(p => p.name).join(',');
          if (viaParams) fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via ${viaParams}`);
        }
        break;
      default:
        fitCmds.push(`f${i}(x) = a${i}*x + b${i}`);
        fitCmds.push(`a${i} = 1; b${i} = 0`);
        fitCmds.push(`fit f${i}(x) ${blockName} using 1:2 via a${i},b${i}`);
    }
  });

  // Data blocks
  const dataBlocks: string[] = [];
  const plotCmds: string[] = [];

  activePlot.layers.forEach((layer, idx) => {
    if (!layer.style.visible) return;
    const ds = project.datasets.find(d => d.id === layer.datasetId);
    const { dataBlock, plotCmd } = generateLayerGNU(layer, ds, idx, '');
    if (dataBlock) dataBlocks.push(dataBlock);
    if (plotCmd) plotCmds.push(plotCmd);
  });

  // Add fit curve plot commands
  project.fits.forEach((fit, i) => {
    if (!fit.visible) return;
    const lc = `"${fit.style.color}"`;
    const lw = fit.style.width;
    const label = fit.label || `Fit ${i + 1}`;
    plotCmds.push(`f${i}(x) lc ${lc} lw ${lw} dt 2 title "${label}"`);
  });

  // Output all blocks
  if (fitDataBlocks.length > 0) {
    lines.push('# === Fit Data ===');
    fitDataBlocks.forEach(b => lines.push(b));
    lines.push('');
  }

  if (dataBlocks.length > 0) {
    lines.push('# === Plot Data ===');
    dataBlocks.forEach(b => lines.push(b));
    lines.push('');
  }

  if (fitCmds.length > 0) {
    lines.push('# === Fit Functions ===');
    fitCmds.forEach(c => lines.push(c));
    lines.push('');
  }

  if (plotCmds.length > 0) {
    lines.push('# === Plot Commands ===');
    lines.push('plot \\');
    lines.push(plotCmds.map((c, i) => `  ${c}${i < plotCmds.length - 1 ? ' \\' : ''}`).join('\n'));
  } else {
    lines.push('# No layers configured');
    lines.push('plot sin(x) title "sin(x)" with lines');
  }

  lines.push('');
  lines.push('# === End of Script ===');

  return lines.join('\n');
}
