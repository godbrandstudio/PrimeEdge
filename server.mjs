import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleEnquiry } from './api/enquiry.mjs';

const root=fileURLToPath(new URL('./dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(pathname==='/api/enquiry') {await handleEnquiry(req,res);return;}
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
    let target=resolve(root,'.'+pathname);
    if(target!==resolve(root)&&!target.startsWith(resolve(root)+sep)){res.writeHead(400);res.end();return;}
    if(!extname(target))target=resolve(target,'index.html');
    let body,status=200;
    try{body=await readFile(target)}catch{target=resolve(root,'404.html');body=await readFile(target);status=404;}
    res.writeHead(status,{'Content-Type':types[extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:body);
  } catch {if(!res.headersSent)res.writeHead(400);res.end();}
});
const port=Number(process.env.PORT||4321);
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('PrimeEdge listening on port '+port));