import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const FORBIDDEN_PATTERNS = [
  { regex: /\bdangerouslySetInnerHTML\b/, message: 'Forbidden dangerouslySetInnerHTML usage (XSS risk)' },
  { regex: /\.innerHTML\s*=/, message: 'Forbidden innerHTML assignment (XSS risk)' },
  { regex: /\beval\s*\(/, message: 'Forbidden eval() call' },
  { regex: /\bnew\s+Function\s*\(/, message: 'Forbidden new Function() call' },
  { regex: /\bdocument\.write\s*\(/, message: 'Forbidden document.write() call' },
  { regex: /\bfetch\s*\(/, message: 'Forbidden external fetch() call in 100% client-side toolbox' },
];

const SOURCE_DIR = join(process.cwd(), 'src');
const ALLOWED_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx']);

function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...walk(full));
    } else if (ALLOWED_EXTS.has(extname(full))) {
      results.push(full);
    }
  }
  return results;
}

const files = walk(SOURCE_DIR);
const violations = [];

for (const file of files) {
  const content = readFileSync(file, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    for (const { regex, message } of FORBIDDEN_PATTERNS) {
      if (regex.test(line)) {
        violations.push(`${file}:${idx + 1} — ${message}`);
      }
    }
  });
}

if (violations.length > 0) {
  console.error('Security & static lint check failed:\n' + violations.join('\n'));
  process.exit(1);
}

console.log(`Security & static lint check passed (${files.length} source files verified).`);
