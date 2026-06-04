// ============================================================
// GNUPlot Scientific Studio - Curve Fitting Engine
// Implements: Linear, Polynomial, Exponential, Power, Gaussian,
//             Lorentz, Logistic, Boltzmann, Hill, Langmuir,
//             Michaelis-Menten, Multi-Gaussian, Boltzmann, User-Defined
// Method: Levenberg-Marquardt nonlinear least squares
// ============================================================

import type { FitType, FitParam, FitResult } from '../types';

type FitFunction = (x: number, params: number[]) => number;
type FitGradient = (x: number, params: number[]) => number[];

interface FitModel {
  func: FitFunction;
  gradient: FitGradient;
  initParams: (xs: number[], ys: number[], degree?: number) => number[];
  paramNames: (degree?: number) => string[];
  equationTemplate: (params: number[], degree?: number) => string;
}

// ---- Numerical gradient (central difference) ----
function numericalGradient(f: FitFunction, x: number, params: number[], eps = 1e-7): number[] {
  return params.map((p, i) => {
    const pPlus = [...params];
    const pMinus = [...params];
    pPlus[i] = p + eps;
    pMinus[i] = p - eps;
    return (f(x, pPlus) - f(x, pMinus)) / (2 * eps);
  });
}

// ---- Levenberg-Marquardt ----
function levenbergMarquardt(
  xs: number[], ys: number[],
  model: FitModel,
  initP: number[],
  maxIter = 1000,
  tol = 1e-10
): { params: number[]; iterations: number; converged: boolean; covariance: number[][] } {

  let p = [...initP];
  const n = xs.length;
  const m = p.length;
  let lambda = 1e-3;
  let prevSSE = Infinity;
  let converged = false;
  let iteration = 0;

  for (iteration = 0; iteration < maxIter; iteration++) {
    // Compute residuals and Jacobian
    const r = xs.map((x, i) => ys[i] - model.func(x, p));
    const J: number[][] = xs.map(x => numericalGradient(model.func, x, p));

    // Compute JTJ and JTr
    const JTJ: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
    const JTr: number[] = new Array(m).fill(0);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        for (let k = 0; k < m; k++) {
          JTJ[j][k] += J[i][j] * J[i][k];
        }
        JTr[j] += J[i][j] * r[i];
      }
    }

    // Augmented JTJ = JTJ + lambda * diag(JTJ)
    const A: number[][] = JTJ.map((row, i) =>
      row.map((v, j) => i === j ? v * (1 + lambda) : v)
    );

    // Solve A * dp = JTr using Gaussian elimination
    const dp = gaussianElimination(A, JTr);
    if (!dp) {
      lambda *= 10;
      continue;
    }

    const pNew = p.map((pi, i) => pi + dp[i]);

    // Compute new SSE
    const rNew = xs.map((x, i) => ys[i] - model.func(x, pNew));
    const sseNew = rNew.reduce((s, ri) => s + ri * ri, 0);
    const sseCur = r.reduce((s, ri) => s + ri * ri, 0);

    if (sseNew < sseCur) {
      p = pNew;
      lambda /= 10;
      if (Math.abs(sseCur - sseNew) / (sseCur + 1e-100) < tol) {
        converged = true;
        break;
      }
    } else {
      lambda *= 10;
      if (lambda > 1e10) break;
    }

    prevSSE = sseNew;
  }

  // Compute covariance (J^T J)^-1 * sigma^2
  const r = xs.map((x, i) => ys[i] - model.func(x, p));
  const sse = r.reduce((s, ri) => s + ri * ri, 0);
  const dof = Math.max(n - m, 1);
  const sigma2 = sse / dof;

  const J: number[][] = xs.map(x => numericalGradient(model.func, x, p));
  const JTJ: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      for (let k = 0; k < m; k++) {
        JTJ[j][k] += J[i][j] * J[i][k];
      }
    }
  }
  const covariance = matrixInverse(JTJ) ?? Array.from({ length: m }, () => new Array(m).fill(0));
  const scaledCov = covariance.map(row => row.map(v => v * sigma2));

  return { params: p, iterations: iteration, converged, covariance: scaledCov };
}

function gaussianElimination(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const aug: number[][] = A.map((row, i) => [...row, b[i]]);

  for (let i = 0; i < n; i++) {
    // Pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) maxRow = k;
    }
    [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];

    if (Math.abs(aug[i][i]) < 1e-14) return null;

    for (let k = i + 1; k < n; k++) {
      const factor = aug[k][i] / aug[i][i];
      for (let j = i; j <= n; j++) {
        aug[k][j] -= factor * aug[i][j];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = aug[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= aug[i][j] * x[j];
    }
    x[i] /= aug[i][i];
  }
  return x;
}

function matrixInverse(M: number[][]): number[][] | null {
  const n = M.length;
  const aug: number[][] = M.map((row, i) => {
    const r = [...row, ...new Array(n).fill(0)];
    r[n + i] = 1;
    return r;
  });

  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) maxRow = k;
    }
    [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];
    if (Math.abs(aug[i][i]) < 1e-14) return null;
    const pivot = aug[i][i];
    for (let j = 0; j < 2 * n; j++) aug[i][j] /= pivot;
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const factor = aug[k][i];
      for (let j = 0; j < 2 * n; j++) aug[k][j] -= factor * aug[i][j];
    }
  }

  return aug.map(row => row.slice(n));
}

// ---- Fit Models ----
const FIT_MODELS: Record<string, FitModel> = {
  Linear: {
    func: (x, [a, b]) => a * x + b,
    gradient: (x, [a, b]) => [x, 1],
    initParams: (xs, ys) => {
      const n = xs.length;
      const xm = xs.reduce((s, v) => s + v, 0) / n;
      const ym = ys.reduce((s, v) => s + v, 0) / n;
      const ssxy = xs.reduce((s, x, i) => s + (x - xm) * (ys[i] - ym), 0);
      const ssxx = xs.reduce((s, x) => s + (x - xm) ** 2, 0);
      const a = ssxx > 0 ? ssxy / ssxx : 1;
      const b = ym - a * xm;
      return [a, b];
    },
    paramNames: () => ['a', 'b'],
    equationTemplate: ([a, b]) => `y = ${a.toPrecision(5)}·x + ${b.toPrecision(5)}`,
  },
  Polynomial: {
    func: (x, params) => params.reduce((s, c, i) => s + c * x ** i, 0),
    gradient: (x, params) => params.map((_, i) => x ** i),
    initParams: (xs, ys, degree = 2) => new Array(degree + 1).fill(0).map((_, i) => i === 0 ? ys.reduce((s, y) => s + y, 0) / ys.length : 0.1),
    paramNames: (degree = 2) => Array.from({ length: degree + 1 }, (_, i) => `p${i}`),
    equationTemplate: (params) => `y = ` + params.map((p, i) => i === 0 ? p.toPrecision(4) : `${p.toPrecision(4)}·x^${i}`).join(' + '),
  },
  Exponential: {
    func: (x, [A, B]) => A * Math.exp(B * x),
    gradient: (x, [A, B]) => [Math.exp(B * x), A * x * Math.exp(B * x)],
    initParams: (xs, ys) => {
      const A = Math.max(...ys.map(Math.abs)) || 1;
      return [A, 0.01];
    },
    paramNames: () => ['A', 'B'],
    equationTemplate: ([A, B]) => `y = ${A.toPrecision(5)}·e^(${B.toPrecision(5)}·x)`,
  },
  Power: {
    func: (x, [A, B]) => A * Math.pow(Math.abs(x) + 1e-10, B),
    gradient: (x, [A, B]) => [Math.pow(Math.abs(x) + 1e-10, B), A * Math.log(Math.abs(x) + 1e-10) * Math.pow(Math.abs(x) + 1e-10, B)],
    initParams: (xs, ys) => [1, 1],
    paramNames: () => ['A', 'B'],
    equationTemplate: ([A, B]) => `y = ${A.toPrecision(5)}·x^${B.toPrecision(5)}`,
  },
  Logarithm: {
    func: (x, [a, b]) => a * Math.log(Math.abs(x) + 1e-10) + b,
    gradient: (x, [a, b]) => [Math.log(Math.abs(x) + 1e-10), 1],
    initParams: (xs, ys) => [1, ys.reduce((s, y) => s + y, 0) / ys.length],
    paramNames: () => ['a', 'b'],
    equationTemplate: ([a, b]) => `y = ${a.toPrecision(5)}·ln(x) + ${b.toPrecision(5)}`,
  },
  Gaussian: {
    func: (x, [A, mu, sigma]) => A * Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2)),
    gradient: (x, [A, mu, sigma]) => {
      const exp = Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2));
      return [
        exp,
        A * exp * (x - mu) / (sigma ** 2),
        A * exp * (x - mu) ** 2 / (sigma ** 3),
      ];
    },
    initParams: (xs, ys) => {
      const maxY = Math.max(...ys);
      const mu = xs[ys.indexOf(maxY)];
      const sigma = (Math.max(...xs) - Math.min(...xs)) / 4 || 1;
      return [maxY, mu, sigma];
    },
    paramNames: () => ['A', 'μ', 'σ'],
    equationTemplate: ([A, mu, sigma]) => `y = ${A.toPrecision(5)}·exp(-(x-${mu.toPrecision(4)})²/(2·${sigma.toPrecision(4)}²))`,
  },
  MultiGaussian: {
    func: (x, params) => {
      let sum = 0;
      for (let i = 0; i < params.length; i += 3) {
        const A = params[i], mu = params[i + 1], sigma = params[i + 2];
        if (sigma !== 0) sum += A * Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2));
      }
      return sum;
    },
    gradient: (x, params) => {
      const g: number[] = [];
      for (let i = 0; i < params.length; i += 3) {
        const A = params[i], mu = params[i + 1], sigma = params[i + 2];
        const exp = Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2));
        g.push(exp);
        g.push(A * exp * (x - mu) / (sigma ** 2));
        g.push(A * exp * (x - mu) ** 2 / (sigma ** 3));
      }
      return g;
    },
    initParams: (xs, ys) => {
      const maxY = Math.max(...ys);
      const mu = xs[ys.indexOf(maxY)];
      const sigma = (Math.max(...xs) - Math.min(...xs)) / 4 || 1;
      return [maxY, mu, sigma, maxY / 2, mu + sigma, sigma];
    },
    paramNames: () => ['A1', 'μ1', 'σ1', 'A2', 'μ2', 'σ2'],
    equationTemplate: (params) => `y = Σ Aᵢ·exp(-(x-μᵢ)²/(2σᵢ²))`,
  },
  Lorentz: {
    func: (x, [A, x0, gamma]) => A * gamma ** 2 / ((x - x0) ** 2 + gamma ** 2),
    gradient: (x, [A, x0, gamma]) => {
      const denom = (x - x0) ** 2 + gamma ** 2;
      return [
        gamma ** 2 / denom,
        2 * A * gamma ** 2 * (x - x0) / denom ** 2,
        A * (2 * gamma * denom - 2 * gamma ** 3) / denom ** 2,
      ];
    },
    initParams: (xs, ys) => {
      const maxY = Math.max(...ys);
      const x0 = xs[ys.indexOf(maxY)];
      return [maxY, x0, (Math.max(...xs) - Math.min(...xs)) / 4 || 1];
    },
    paramNames: () => ['A', 'x₀', 'γ'],
    equationTemplate: ([A, x0, gamma]) => `y = ${A.toPrecision(4)}·γ²/((x-${x0.toPrecision(4)})²+γ²), γ=${gamma.toPrecision(4)}`,
  },
  Logistic: {
    func: (x, [L, k, x0]) => L / (1 + Math.exp(-k * (x - x0))),
    gradient: (x, [L, k, x0]) => {
      const e = Math.exp(-k * (x - x0));
      const denom = (1 + e) ** 2;
      return [1 / (1 + e), L * (x - x0) * e / denom, L * k * e / denom];
    },
    initParams: (xs, ys) => [Math.max(...ys), 1, xs[Math.floor(xs.length / 2)]],
    paramNames: () => ['L', 'k', 'x₀'],
    equationTemplate: ([L, k, x0]) => `y = ${L.toPrecision(4)}/(1+e^(-${k.toPrecision(4)}·(x-${x0.toPrecision(4)})))`,
  },
  Boltzmann: {
    func: (x, [A1, A2, x0, dx]) => A2 + (A1 - A2) / (1 + Math.exp((x - x0) / dx)),
    gradient: (x, [A1, A2, x0, dx]) => {
      const e = Math.exp((x - x0) / dx);
      const denom = (1 + e) ** 2;
      return [
        1 / (1 + e),
        1 - 1 / (1 + e),
        (A1 - A2) * e / (dx * denom),
        -(A1 - A2) * (x - x0) * e / (dx ** 2 * denom),
      ];
    },
    initParams: (xs, ys) => [Math.max(...ys), Math.min(...ys), xs[Math.floor(xs.length / 2)], (Math.max(...xs) - Math.min(...xs)) / 4],
    paramNames: () => ['A1', 'A2', 'x₀', 'dx'],
    equationTemplate: ([A1, A2, x0, dx]) => `y = A2+(A1-A2)/(1+e^((x-x0)/dx))`,
  },
  Hill: {
    func: (x, [Vmax, K, n]) => Vmax * Math.pow(Math.abs(x), n) / (Math.pow(Math.abs(K), n) + Math.pow(Math.abs(x), n)),
    gradient: (x, params) => numericalGradient((xi, p) => FIT_MODELS.Hill.func(xi, p), x, params),
    initParams: (xs, ys) => [Math.max(...ys), xs[Math.floor(xs.length / 2)], 1],
    paramNames: () => ['Vmax', 'K', 'n'],
    equationTemplate: ([Vmax, K, n]) => `y = ${Vmax.toPrecision(4)}·x^n/(${K.toPrecision(4)}^n+x^n), n=${n.toPrecision(3)}`,
  },
  Langmuir: {
    func: (x, [Qmax, K]) => Qmax * x / (K + x),
    gradient: (x, [Qmax, K]) => [x / (K + x), -Qmax * x / (K + x) ** 2],
    initParams: (xs, ys) => [Math.max(...ys), xs[Math.floor(xs.length / 2)]],
    paramNames: () => ['Qmax', 'K'],
    equationTemplate: ([Qmax, K]) => `y = ${Qmax.toPrecision(4)}·x/(${K.toPrecision(4)}+x)`,
  },
  MichaelisMenten: {
    func: (x, [Vmax, Km]) => Vmax * x / (Km + x),
    gradient: (x, [Vmax, Km]) => [x / (Km + x), -Vmax * x / (Km + x) ** 2],
    initParams: (xs, ys) => [Math.max(...ys), xs[Math.floor(xs.length / 2)]],
    paramNames: () => ['Vmax', 'Km'],
    equationTemplate: ([Vmax, Km]) => `y = ${Vmax.toPrecision(4)}·x/(${Km.toPrecision(4)}+x)`,
  },
};

function parseUserFormula(formula: string, paramNames: string[]): FitFunction | null {
  try {
    const body = formula
      .replace(/\^/g, '**')
      .replace(/exp\(/g, 'Math.exp(')
      .replace(/log\(/g, 'Math.log(')
      .replace(/sin\(/g, 'Math.sin(')
      .replace(/cos\(/g, 'Math.cos(')
      .replace(/sqrt\(/g, 'Math.sqrt(')
      .replace(/abs\(/g, 'Math.abs(')
      .replace(/pi/g, 'Math.PI')
      .replace(/e(?![a-zA-Z])/g, 'Math.E');

    const paramDestructure = paramNames.join(', ');
    // eslint-disable-next-line no-new-func
    const fn = new Function('x', ...paramNames, `return ${body};`);
    return (x: number, params: number[]) => fn(x, ...params);
  } catch {
    return null;
  }
}

export function runFit(
  xs: number[], ys: number[],
  fitType: FitType,
  polynomialDegree: number,
  userFormula?: string,
  userParamNames?: string[]
): FitResult {
  if (xs.length < 2) {
    throw new Error('Need at least 2 data points for fitting');
  }

  const modelKey = fitType === 'UserDefined' ? 'Linear' : fitType;
  let model: FitModel = FIT_MODELS[modelKey] ?? FIT_MODELS.Linear;

  let userFunc: FitFunction | null = null;
  let finalParamNames: string[] = model.paramNames(polynomialDegree);

  if (fitType === 'UserDefined' && userFormula && userParamNames?.length) {
    userFunc = parseUserFormula(userFormula, userParamNames);
    if (userFunc) {
      finalParamNames = userParamNames;
      model = {
        func: userFunc,
        gradient: (x, params) => numericalGradient(userFunc!, x, params),
        initParams: () => new Array(userParamNames.length).fill(1),
        paramNames: () => userParamNames,
        equationTemplate: (params) => `y = ${userFormula}`,
      };
    }
  }

  const initP = model.initParams(xs, ys, polynomialDegree);
  const { params, iterations, converged, covariance } = levenbergMarquardt(xs, ys, model, initP);

  // Compute R²
  const yMean = ys.reduce((s, y) => s + y, 0) / ys.length;
  const ssTot = ys.reduce((s, y) => s + (y - yMean) ** 2, 0);
  const ssRes = xs.reduce((s, x, i) => s + (ys[i] - model.func(x, params)) ** 2, 0);
  const rSquared = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 1;
  const rmse = Math.sqrt(ssRes / Math.max(xs.length - params.length, 1));

  // Generate fit curve (200 points)
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const fittedX = Array.from({ length: 200 }, (_, i) => xMin + (xMax - xMin) * i / 199);
  const fittedY = fittedX.map(x => model.func(x, params));

  // Extract param errors from covariance diagonal
  const fitParams: FitParam[] = finalParamNames.map((name, i) => ({
    name,
    value: params[i] ?? 0,
    error: covariance[i]?.[i] != null ? Math.sqrt(Math.abs(covariance[i][i])) : undefined,
    fixed: false,
  }));

  return {
    params: fitParams,
    rSquared,
    rmse,
    sse: ssRes,
    iterations,
    converged,
    equation: model.equationTemplate(params, polynomialDegree),
    covMatrix: covariance,
    fittedX,
    fittedY,
  };
}

export function getFitParamNames(fitType: FitType, degree = 2): string[] {
  const model = FIT_MODELS[fitType];
  return model ? model.paramNames(degree) : [];
}
