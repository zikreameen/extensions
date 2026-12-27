const esbuild = require('esbuild');

const watch = process.argv.includes('--watch');

const options = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'dist/extension.js',
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  external: ['vscode'],
  sourcemap: false,
  minify: true,
  logLevel: 'info',
};

async function main() {
  if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    console.log('[zikriyonai] watching…');
  } else {
    await esbuild.build(options);
    console.log('[zikriyonai] build ok -> dist/extension.js');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
