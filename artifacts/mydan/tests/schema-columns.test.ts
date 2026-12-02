import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('../src', import.meta.url));
const generatedTypesPath = fileURLToPath(new URL('../src/types/supabase.generated.ts', import.meta.url));
const columnsPath = fileURLToPath(new URL('../src/lib/columns.ts', import.meta.url));

function parseGeneratedSchema(ts: string): Map<string, Set<string>> {
  const schema = new Map<string, Set<string>>();
  const lines = ts.split(/\r?\n/);
  let inPublicTablesOrViews = false;
  let currentTable: string | null = null;
  let inRow = false;

  for (const line of lines) {
    if (/^\s{4}(Tables|Views):\s*\{$/.test(line)) {
      inPublicTablesOrViews = true;
      currentTable = null;
      inRow = false;
      continue;
    }
    if (/^\s{4}Functions:\s*\{$/.test(line)) {
      break;
    }
    if (!inPublicTablesOrViews) continue;

    const tableMatch = line.match(/^\s{6}([a-z0-9_]+):\s*\{$/);
    if (tableMatch) {
      currentTable = tableMatch[1];
      schema.set(currentTable, new Set());
      inRow = false;
      continue;
    }
    if (currentTable && /^\s{8}Row:\s*\{$/.test(line)) {
      inRow = true;
      continue;
    }
    if (inRow && /^\s{8}\}$/.test(line)) {
      inRow = false;
      continue;
    }
    if (inRow && currentTable) {
      const colMatch = line.match(/^\s{10}([a-z0-9_]+):/);
      if (colMatch) schema.get(currentTable)!.add(colMatch[1]);
    }
  }
  return schema;
}

function loadColumnConstants(): Record<string, string> {
  const txt = readFileSync(columnsPath, 'utf8');
  const out: Record<string, string> = {};
  for (const m of txt.matchAll(/export const (\w+)\s*=\s*(['"`])([\s\S]*?)\2;/g)) {
    out[m[1]] = m[3];
  }
  // Resolve simple template interpolations like VISIT_JOIN = `${VISIT_COLUMNS},customers(...)`
  for (const [k, v] of Object.entries(out)) {
    out[k] = v.replace(/\$\{(\w+)\}/g, (_, ref) => out[ref] ?? '');
  }
  return out;
}

function walkTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walkTs(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

function checkSelectColumns(
  schema: Map<string, Set<string>>,
  table: string,
  selectExpr: string,
  fileRel: string,
  line: number,
  issues: string[],
) {
  let depth = 0;
  let cur = '';
  const parts: string[] = [];
  for (const ch of selectExpr) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());

  const cols = schema.get(table);
  if (!cols) {
    issues.push(`Unknown table "${table}" in ${fileRel}:${line}`);
    return;
  }

  for (const part of parts) {
    if (!part || part === '*') continue;
    if (part.includes('(')) {
      const jm = part.match(/^([a-z0-9_]+)(?:![a-z0-9_]+)?\(([\s\S]+)\)$/);
      if (jm) {
        const joinTable = jm[1] === 'branch' ? 'branches' : jm[1];
        if (schema.has(joinTable)) {
          checkSelectColumns(schema, joinTable, jm[2], `${fileRel}->${joinTable}`, line, issues);
        }
      }
      continue;
    }
    const rawCol = part.includes(':') ? part.split(':')[1].trim() : part.trim();
    if (rawCol && !cols.has(rawCol)) {
      issues.push(`Missing column ${table}.${rawCol} in ${fileRel}:${line}`);
    }
  }
}

test('every Supabase .from(...).select(...) query in src/ matches supabase.generated.ts', () => {
  const generated = readFileSync(generatedTypesPath, 'utf8');
  const schema = parseGeneratedSchema(generated);
  assert.ok(schema.size >= 35, `Expected generated schema tables/views, got ${schema.size}`);

  const colConsts = loadColumnConstants();
  const issues: string[] = [];

  for (const file of walkTs(srcDir)) {
    let txt = readFileSync(file, 'utf8');
    for (const [k, v] of Object.entries(colConsts)) {
      txt = txt.replaceAll('${' + k + '}', v).replaceAll(`.select(${k})`, `.select('${v}')`);
    }
    const re = /\.from\(\s*['"]([a-z0-9_]+)['"]\s*(?:as\s+any)?\s*\)?(?:\s*as\s+any)?\)?[\s\S]{0,120}?\.select\(\s*(?:'([^']+)'|"([^"]+)"|`([^`]+)`)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(txt))) {
      const table = m[1];
      const selectExpr = m[2] || m[3] || m[4];
      const fileRel = relative(srcDir, file).replace(/\\/g, '/');
      const line = txt.slice(0, m.index).split('\n').length;
      if (!selectExpr || selectExpr.includes('${')) continue;
      checkSelectColumns(schema, table, selectExpr, fileRel, line, issues);
    }
  }

  assert.deepEqual(issues, []);
});
