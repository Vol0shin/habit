import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const root=new URL('../docs/',import.meta.url)
const types={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.js':'text/javascript; charset=utf-8',
  '.css':'text/css','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'}
const port=Number(process.env.PORT||4173)
createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname
    const url=new URL(path==='/'?'index.html':'.'+path,root)
    const type=types[extname(url.pathname)]
    if(!url.href.startsWith(root.href)||!type) throw Error()
    const content=await readFile(url)
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'})
    res.end(content)
  } catch { res.writeHead(404);res.end() }
}).listen(port,'127.0.0.1',()=>console.log('Bunny · http://127.0.0.1:'+port))
