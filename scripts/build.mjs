// Продакшн-сборка «Шаурма Бит»: собирает только игровые файлы в dist/.
import { cp, mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const ROOT_FILES = ['index.html', 'styles.css'];
const SRC_DIR = path.join(ROOT, 'src');

await rm(OUT, { recursive: true, force: true });
await mkdir(path.join(OUT, 'src'), { recursive: true });

for (const name of ROOT_FILES) {
  await cp(path.join(ROOT, name), path.join(OUT, name));
}

const srcEntries = await readdir(SRC_DIR, { withFileTypes: true });
const srcFiles = srcEntries
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => entry.name)
  .sort();

if (!srcFiles.length) throw new Error('В src/ не найдены JS-модули');

for (const name of srcFiles) {
  await cp(path.join(ROOT, name), path.join(OUT, name));
}

// Проверяем, что все относительные импорты и ссылки из index.html есть в сборке.
const importRe = /(?:from\s+|import\s*\()\s*['"](\.{1,2}\/[^'"]+)['"]/g;
for (const name of srcFiles) {
  const code = await readFile(path.join(OUT, 'src', name), 'utf8');
  for (const match of code.matchAll(importRe)) {
    const target = path.resolve(OUT, 'src', match[1]);
    try {
      await stat(target);
    } catch {
      throw new Error(`Битый импорт в src/${name}: ${match[1]}`);
    }
  }
}

const html = await readFile(path.join(OUT, 'index.html'), 'utf8');
for (const ref of ['styles.css', 'src/main.js']) {
  if (!html.includes(`"/${ref}"`)) throw new Error(`index.html не ссылается на /${ref}`);
  await stat(path.join(OUT, ref));
}
// Игра не должна подгружать внешние ресурсы (data-URI и xmlns в SVG не считаются).
if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(html)) {
  throw new Error('index.html ссылается на внешний ресурс');
}
for (const name of [`styles.css`, ...srcFiles.map((file) => `src/${file}`)]) {
  const text = await readFile(path.join(OUT, name), 'utf8');
  if (/https?:\/\//.test(text)) throw new Error(`Внешняя ссылка в ${name}`);
}

let total = 0;
for (const rel of [...ROOT_FILES, ...srcFiles.map((name) => `src/${name}`)]) {
  const info = await stat(path.join(OUT, rel));
  total += info.size;
  console.log(`  ${rel.padEnd(22)} ${(info.size / 1024).toFixed(1)} КБ`);
}
console.log(`Сборка готова: dist/ (${(total / 1024).toFixed(1)} КБ, ${ROOT_FILES.length + srcFiles.length} файлов)`);