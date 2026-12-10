import sidebarCommands from './sidebar-commands.json' with { type: 'json' }
import { commandReference } from './command-contracts.mjs'
import { build } from 'esbuild'
import ts from 'typescript'
import { resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'

const config = ts.getParsedCommandLineOfConfigFile(resolve('tsconfig.json'), {}, {
  ...ts.sys, onUnRecoverableConfigFileDiagnostic(diagnostic) {
    throw Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
  }
})
const program = ts.createProgram(config.fileNames, config.options)
const diagnostics = [...config.errors, ...ts.getPreEmitDiagnostics(program)]
if (diagnostics.length) {
  process.stderr.write(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name, getCurrentDirectory: ts.sys.getCurrentDirectory, getNewLine: () => '\n'
  }))
  process.exit(1)
}
if (process.argv.includes('--typecheck')) process.exit(0)

await mkdir('dist', { recursive: true })
const reference = commandReference(sidebarCommands)
await build({
  define: { SEARSUITE_COMMAND_REFERENCE: JSON.stringify(reference) },
  entryPoints: ['src/host.ts'], loader: { '.txt': 'text' }, bundle: true, platform: 'node', format: 'esm',
  packages: 'external', outfile: 'dist/host.mjs', target: 'node22'
})
const sheet = await build({
  entryPoints: ['src/sheet.ts'], loader: { '.png': 'dataurl', '.svg': 'dataurl' }, bundle: true, platform: 'browser', format: 'iife',
  minify: true, write: false, target: 'es2022', define: { 'process.env.NODE_ENV': '"production"', SEARSUITE_COMMAND_CONTRACTS: JSON.stringify(sidebarCommands) }
})
const client = await build({
  entryPoints: ['src/panel.ts'], loader: { '.png': 'dataurl', '.html': 'text' }, bundle: true, platform: 'browser', format: 'cjs',
  external: ['react'], write: false, target: 'es2022', define: { SHEET_SCRIPT: JSON.stringify(sheet.outputFiles[0].text) }
})
const clientModule = `window.__ModuleLoader__.load({
  id: "dsh-plugin-searsuite",
  factory: require => {
    const module = { exports: {} };
    const exports = module.exports;
    ${client.outputFiles[0].text}
    return module.exports;
  },
});
`
await writeFile('dist/client.js', clientModule)
