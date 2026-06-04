// ============================================================
// GNUPlot Scientific Studio - Multi-format Data Importer
// Supports: CSV, TSV, TXT, DAT, XLS, XLSX, JSON, XML, YAML
// ============================================================
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import type { Dataset, DataColumn, ColumnType } from '../types';

function inferColumnType(index: number, total: number): ColumnType {
  if (index === 0) return 'X';
  if (index === 1) return 'Y';
  if (index === 2 && total > 3) return 'YError';
  return 'Y';
}

function inferColumnName(index: number, headers: string[]): string {
  if (headers[index] && headers[index].trim()) return headers[index].trim();
  return String.fromCharCode(65 + index); // A, B, C, ...
}

function parseNumbers(rows: string[][]): (number | string | null)[][] {
  return rows.map(row =>
    row.map(cell => {
      if (cell === null || cell === undefined || cell === '') return null;
      const s = String(cell).trim();
      if (s === '' || s === 'NaN' || s === 'NA' || s === 'N/A') return null;
      const n = parseFloat(s);
      return isNaN(n) ? s : n;
    })
  );
}

async function importCSV(text: string, filename: string): Promise<Dataset> {
  return new Promise((resolve, reject) => {
    const result = Papa.parse(text, {
      header: false,
      skipEmptyLines: true,
      dynamicTyping: false,
      delimitersToGuess: [',', '\t', ';', '|', ' '],
    });

    const raw = result.data as string[][];
    if (!raw.length) reject(new Error('Empty file'));

    // Detect header row
    let headers: string[] = [];
    let dataRows: string[][] = raw;
    const firstRow = raw[0];
    const isHeader = firstRow.some(cell => isNaN(parseFloat(String(cell).trim())));
    if (isHeader) {
      headers = firstRow.map(h => String(h));
      dataRows = raw.slice(1);
    }

    const numCols = Math.max(...dataRows.map(r => r.length));
    const columns: DataColumn[] = Array.from({ length: numCols }, (_, i) => ({
      id: uuidv4(),
      name: inferColumnName(i, headers),
      type: inferColumnType(i, numCols),
      format: 'number',
    }));

    const rows = parseNumbers(dataRows);

    resolve({
      id: uuidv4(),
      name: filename.replace(/\.[^.]+$/, ''),
      columns,
      rows,
      filename,
      format: 'csv',
      createdAt: Date.now(),
    });
  });
}

async function importXLSX(buffer: ArrayBuffer, filename: string): Promise<Dataset> {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false }) as string[][];

  if (!raw.length) throw new Error('Empty workbook');

  let headers: string[] = [];
  let dataRows: string[][] = raw;
  const firstRow = raw[0];
  const isHeader = firstRow.some(cell => isNaN(parseFloat(String(cell ?? '').trim())));
  if (isHeader) {
    headers = firstRow.map(h => String(h ?? ''));
    dataRows = raw.slice(1);
  }

  const numCols = Math.max(...dataRows.map(r => r.length));
  const columns: DataColumn[] = Array.from({ length: numCols }, (_, i) => ({
    id: uuidv4(),
    name: inferColumnName(i, headers),
    type: inferColumnType(i, numCols),
    format: 'number',
  }));

  const rows = parseNumbers(dataRows);

  return {
    id: uuidv4(),
    name: filename.replace(/\.[^.]+$/, ''),
    columns,
    rows,
    filename,
    format: 'xlsx',
    createdAt: Date.now(),
  };
}

async function importJSON(text: string, filename: string): Promise<Dataset> {
  const data = JSON.parse(text);
  let records: Record<string, any>[] = [];

  if (Array.isArray(data)) {
    if (typeof data[0] === 'object' && !Array.isArray(data[0])) {
      records = data;
    } else if (Array.isArray(data[0])) {
      // Array of arrays
      const headers = data[0].map((h: any, i: number) =>
        typeof h === 'string' && isNaN(parseFloat(h)) ? h : String.fromCharCode(65 + i)
      );
      const dataRows = data.slice(1).map((row: any[]) =>
        headers.reduce((acc: any, h: string, i: number) => { acc[h] = row[i]; return acc; }, {})
      );
      records = dataRows;
    }
  } else if (typeof data === 'object') {
    // Single object - convert to array
    records = [data];
  }

  if (!records.length) throw new Error('No data found in JSON');

  const keys = Object.keys(records[0]);
  const columns: DataColumn[] = keys.map((key, i) => ({
    id: uuidv4(),
    name: key,
    type: inferColumnType(i, keys.length),
    format: 'number',
  }));

  const rows = parseNumbers(records.map(r => keys.map(k => String(r[k] ?? ''))));

  return {
    id: uuidv4(),
    name: filename.replace(/\.[^.]+$/, ''),
    columns,
    rows,
    filename,
    format: 'json',
    createdAt: Date.now(),
  };
}

async function importXML(text: string, filename: string): Promise<Dataset> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(text, 'text/xml');
  const rows = doc.querySelectorAll('row, record, data, item, entry');
  if (!rows.length) throw new Error('No data rows found in XML');

  const allKeys = new Set<string>();
  rows.forEach(row => {
    Array.from(row.children).forEach(child => allKeys.add(child.tagName));
    Array.from(row.attributes).forEach(attr => allKeys.add(attr.name));
  });

  const keys = Array.from(allKeys);
  const columns: DataColumn[] = keys.map((key, i) => ({
    id: uuidv4(),
    name: key,
    type: inferColumnType(i, keys.length),
    format: 'number',
  }));

  const dataRows = Array.from(rows).map(row => {
    return keys.map(key => {
      const child = row.querySelector(key);
      if (child) return child.textContent || '';
      const attr = row.getAttribute(key);
      return attr || '';
    });
  });

  const parsedRows = parseNumbers(dataRows);

  return {
    id: uuidv4(),
    name: filename.replace(/\.[^.]+$/, ''),
    columns,
    rows: parsedRows,
    filename,
    format: 'xml',
    createdAt: Date.now(),
  };
}

async function importYAML(text: string, filename: string): Promise<Dataset> {
  // Simple YAML parser for list of objects
  const lines = text.split('\n');
  const records: Record<string, any>[] = [];
  let current: Record<string, any> | null = null;

  for (const line of lines) {
    if (line.trim().startsWith('-') && !line.includes(':')) {
      if (current) records.push(current);
      current = {};
    } else if (line.trim().startsWith('-') && line.includes(':')) {
      if (current) records.push(current);
      current = {};
      const [, keyVal] = line.split('-', 2);
      const [key, val] = keyVal.split(':').map(s => s.trim());
      if (current && key) current[key] = val;
    } else if (line.includes(':') && current !== null) {
      const [key, ...vals] = line.split(':');
      const k = key.trim();
      const v = vals.join(':').trim();
      if (k && !k.startsWith('#')) current[k] = v;
    }
  }
  if (current && Object.keys(current).length > 0) records.push(current);

  if (!records.length) {
    // Try as key-value pairs
    const kv: Record<string, any> = {};
    for (const line of lines) {
      if (line.includes(':') && !line.trim().startsWith('#')) {
        const [key, ...vals] = line.split(':');
        kv[key.trim()] = vals.join(':').trim();
      }
    }
    if (Object.keys(kv).length) records.push(kv);
  }

  if (!records.length) throw new Error('No data found in YAML');

  const keys = Object.keys(records[0]);
  const columns: DataColumn[] = keys.map((key, i) => ({
    id: uuidv4(),
    name: key,
    type: inferColumnType(i, keys.length),
    format: 'number',
  }));

  const rows = parseNumbers(records.map(r => keys.map(k => String(r[k] ?? ''))));

  return {
    id: uuidv4(),
    name: filename.replace(/\.[^.]+$/, ''),
    columns,
    rows,
    filename,
    format: 'yaml',
    createdAt: Date.now(),
  };
}

export async function importFile(file: File): Promise<Dataset> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const binaryFormats = ['xls', 'xlsx', 'ods'];

  if (binaryFormats.includes(ext)) {
    const buffer = await file.arrayBuffer();
    return importXLSX(buffer, file.name);
  }

  const text = await file.text();

  switch (ext) {
    case 'json': return importJSON(text, file.name);
    case 'xml': return importXML(text, file.name);
    case 'yaml':
    case 'yml': return importYAML(text, file.name);
    case 'csv':
    case 'tsv':
    case 'txt':
    case 'dat':
    default:
      return importCSV(text, file.name);
  }
}

export async function importFiles(files: File[]): Promise<Dataset[]> {
  return Promise.all(files.map(f => importFile(f)));
}

export function generateSampleDataset(type: 'sine' | 'scatter' | 'errorbar' | 'multi'): Dataset {
  const id = uuidv4();

  if (type === 'sine') {
    const n = 100;
    const columns: DataColumn[] = [
      { id: uuidv4(), name: 'X', type: 'X', format: 'number' },
      { id: uuidv4(), name: 'Sin(X)', type: 'Y', format: 'number' },
      { id: uuidv4(), name: 'Cos(X)', type: 'Y', format: 'number' },
    ];
    const rows = Array.from({ length: n }, (_, i) => {
      const x = (i / (n - 1)) * 4 * Math.PI - 2 * Math.PI;
      return [x, Math.sin(x), Math.cos(x)] as (number | string | null)[];
    });
    return { id, name: 'Sine Wave', columns, rows, format: 'sample', createdAt: Date.now() };
  }

  if (type === 'scatter') {
    const n = 80;
    const columns: DataColumn[] = [
      { id: uuidv4(), name: 'X', type: 'X', format: 'number' },
      { id: uuidv4(), name: 'Y', type: 'Y', format: 'number' },
      { id: uuidv4(), name: 'Y Error', type: 'YError', format: 'number' },
    ];
    const rows = Array.from({ length: n }, (_, i) => {
      const x = i * 0.25;
      const y = 2 * x + 1 + (Math.random() - 0.5) * 4;
      const yerr = 0.5 + Math.random() * 1.5;
      return [x, y, yerr] as (number | string | null)[];
    });
    return { id, name: 'Linear Scatter', columns, rows, format: 'sample', createdAt: Date.now() };
  }

  if (type === 'errorbar') {
    const n = 20;
    const columns: DataColumn[] = [
      { id: uuidv4(), name: 'Concentration', type: 'X', format: 'number' },
      { id: uuidv4(), name: 'Response', type: 'Y', format: 'number' },
      { id: uuidv4(), name: 'Std Error', type: 'YError', format: 'number' },
    ];
    const rows = Array.from({ length: n }, (_, i) => {
      const x = i + 1;
      const y = 100 * x / (x + 5) + (Math.random() - 0.5) * 10;
      const yerr = 2 + Math.random() * 5;
      return [x, y, yerr] as (number | string | null)[];
    });
    return { id, name: 'Dose Response', columns, rows, format: 'sample', createdAt: Date.now() };
  }

  // multi
  const n = 50;
  const columns: DataColumn[] = [
    { id: uuidv4(), name: 'Time', type: 'X', format: 'number' },
    { id: uuidv4(), name: 'A', type: 'Y', format: 'number' },
    { id: uuidv4(), name: 'B', type: 'Y', format: 'number' },
    { id: uuidv4(), name: 'C', type: 'Y', format: 'number' },
    { id: uuidv4(), name: 'A Err', type: 'YError', format: 'number' },
  ];
  const rows = Array.from({ length: n }, (_, i) => {
    const x = i * 0.2;
    return [
      x,
      Math.exp(-0.1 * x) * Math.cos(x),
      Math.exp(-0.05 * x) * Math.sin(x),
      0.5 * Math.tanh(x - 5),
      0.05 + Math.random() * 0.1,
    ] as (number | string | null)[];
  });
  return { id, name: 'Multi-Channel', columns, rows, format: 'sample', createdAt: Date.now() };
}
