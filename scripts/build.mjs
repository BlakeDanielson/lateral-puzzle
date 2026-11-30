import { build } from 'esbuild';
await build({entryPoints:['client/account.js'],bundle:true,minify:true,format:'esm',platform:'browser',target:['es2022'],outfile:'public/account.bundle.js',sourcemap:false});
