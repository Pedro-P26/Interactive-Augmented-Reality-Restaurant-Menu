import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const output = resolve(root, 'dist');
if (dirname(output) !== root || output === root) throw new Error('Diretório de build inválido.');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'carta.html', 'ar.html', 'src', 'data', 'assets', 'vendor']) {
  await stat(resolve(root, name));
  await cp(resolve(root, name), resolve(output, name), { recursive: true });
}
console.log('Build estático criado em dist/. Compatível com publicação num subdiretório, incluindo GitHub Pages.');
