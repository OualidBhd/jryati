import {build} from 'esbuild'
import {mkdir,cp,copyFile,writeFile} from 'node:fs/promises'
await mkdir('dist',{recursive:true})
await cp('public','dist',{recursive:true})
await copyFile('index.html','dist/index.html')
await copyFile('src/globals.css','dist/styles.css')
await writeFile('dist/.nojekyll','')
await build({entryPoints:['src/index.tsx'],bundle:true,jsx:'automatic',outfile:'dist/app.js',minify:true,target:'es2020',legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}})
