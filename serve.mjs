import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain'}
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const file=path==='/'?'index.html':path.slice(1)
 if(!/^[\w-]+\.\w+$/.test(file)){res.writeHead(404).end();return}
 try{const content=await readFile('dist/'+file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(content)}
 catch{res.writeHead(404).end()}
}).listen(8080,'127.0.0.1',()=>console.log('http://127.0.0.1:8080'))
