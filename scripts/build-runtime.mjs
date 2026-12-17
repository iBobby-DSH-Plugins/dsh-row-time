import { rmSync } from 'node:fs'
import { build } from 'tsdown'

// The build owns only this package's generated runtime directory.
rmSync('lib', { recursive: true, force: true })

await build({
  entry: ['src/index.ts'],
  outDir: 'lib',
  root: 'src',
  unbundle: true,
  platform: 'node',
  format: 'esm',
  outExtensions: () => ({ js: '.js' }),
  target: 'node22',
  sourcemap: true,
  clean: false,
  dts: false,
  deps: { neverBundle: [/.*/] },
})

await build({
  entry: ['src/client/index.tsx'],
  outDir: 'lib',
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  sourcemap: true,
  clean: false,
  dts: false,
  tsconfig: 'tsconfig.client.json',
  deps: { neverBundle: ['react', 'react/jsx-runtime'] },
  outputOptions: {
    entryFileNames: 'client.js',
    banner: 'window.__ModuleLoader__.load({ id: "dsh-row-time", factory: (require) => {',
    intro: 'var module = { exports: {} }; var exports = module.exports;',
    footer: 'return module.exports; } });',
  },
})
