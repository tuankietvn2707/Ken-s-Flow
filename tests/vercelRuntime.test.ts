import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Vite/esbuild and tsx resolve extensionless TypeScript imports locally. Vercel's
// emitted API entry runs in plain Node ESM, so test that artifact without a loader.
function emitRuntimeGraph(destination: string): string[] {
  const pending = ['api/index.ts'];
  const visited = new Set<string>();
  while (pending.length) {
    const relativePath = pending.pop()!;
    if (visited.has(relativePath)) continue;
    visited.add(relativePath);
    const input = fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
    const output = ts.transpileModule(input, {
      fileName: relativePath,
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, esModuleInterop: true },
    }).outputText;
    const outputPath = path.join(destination, relativePath.replace(/\.ts$/, '.js'));
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, output);
    const ast = ts.createSourceFile(outputPath, output, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
    for (const statement of ast.statements) {
      if (!(ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement))) continue;
      const specifier = statement.moduleSpecifier;
      if (!specifier || !ts.isStringLiteral(specifier) || !specifier.text.startsWith('.')) continue;
      const sourcePath = path.posix.normalize(path.posix.join(path.posix.dirname(relativePath), specifier.text.replace(/\.js$/, '') + '.ts'));
      assert.ok(fs.existsSync(path.join(projectRoot, sourcePath)), `Missing source dependency: ${sourcePath}`);
      pending.push(sourcePath);
    }
  }
  fs.writeFileSync(path.join(destination, 'package.json'), JSON.stringify({ type: 'module' }));
  fs.symlinkSync(path.join(projectRoot, 'node_modules'), path.join(destination, 'node_modules'), 'dir');
  return [...visited];
}

test('Vercel API loads as emitted JavaScript and serves JSON in plain Node ESM', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'tutorflow-runtime-'));
  try {
    const modules = emitRuntimeGraph(output);
    assert.ok(modules.length >= 8, 'The full backend module graph must be exercised');
    const script = `
      import assert from 'node:assert/strict';
      import { pathToFileURL } from 'node:url';
      const { default: app } = await import(pathToFileURL(process.argv[1]).href);
      assert.equal(typeof app, 'function');
      const server = app.listen(0, '127.0.0.1');
      await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
      try {
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/server-time');
        assert.equal(response.status, 200);
        assert.match(response.headers.get('content-type'), /application\\/json/);
        const data = await response.json();
        assert.equal(typeof data.epochMs, 'number');
        console.log('PLAIN_NODE_ESM_API_OK');
      } finally { await new Promise(resolve => server.close(resolve)); }
    `;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script, path.join(output, 'api/index.js')], {
      cwd: output, env: { ...process.env, NODE_OPTIONS: '', NODE_ENV: 'production', VERCEL: '1' }, encoding: 'utf8', timeout: 15_000,
    });
    assert.equal(result.status, 0, result.stderr || String(result.error || 'Runtime failed'));
    assert.match(result.stdout, /PLAIN_NODE_ESM_API_OK/);
  } finally {
    fs.rmSync(output, { recursive: true, force: true });
  }
});
