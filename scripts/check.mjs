import { readdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
for (const folder of ['src', 'scripts', 'tests']) {
  for (const name of await readdir(folder)) if (/\.(m?js)$/.test(name)) execFileSync(process.execPath, ['--check', `${folder}/${name}`], { stdio: 'inherit' });
}
for (const name of ['index.html', 'carta.html', 'ar.html']) {
  const html = await readFile(name, 'utf8');
  if (!html.includes('lang="pt-PT"') || !html.includes('name="viewport"')) throw new Error(`Metadados em falta: ${name}`);
}
console.log('Sintaxe JavaScript e metadados HTML verificados.');
