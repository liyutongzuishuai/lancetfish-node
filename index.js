const http=require('http');const net=require('net');const{WebSocketServer}=require('ws');
const UUID='ecf65abf-02e8-4fe4-820e-7a472ce78e4e';const PATH='/tk-rail';
const server=http.createServer((req,res)=>{res.writeHead(200);res.end('ok');});
const wss=new WebSocketServer({noServer:true});
server.on('upgrade',(req,socket,head)=>{if(new URL(req.url,'http://x').pathname!==PATH){socket.destroy();return;}wss.handleUpgrade(req,socket,head,(ws)=>wss.emit('connection',ws,req));});
function uuidOk(b){const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return (h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20))===UUID;}
wss.on('connection',(ws)=>{let remote=null,headerDone=false,resp=null;
ws.on('message',(data)=>{const buf=Buffer.isBuffer(data)?data:Buffer.from(data);
if(remote){remote.write(buf);return;}if(headerDone)return;
try{if(buf.length<24)throw 0;const ver=buf[0];if(!uuidOk(buf.slice(1,17)))throw 0;const al=buf[17];if(buf[18+al]!==1)throw 0;const port=buf.readUInt16BE(19+al);let i=21+al;const type=buf[i++];let host='';
if(type===1){host=[...buf.slice(i,i+4)].join('.');i+=4;}else if(type===2){const l=buf[i++];host=buf.slice(i,i+l).toString();i+=l;}else if(type===3){const p=[];for(let j=0;j<16;j+=2)p.push(buf.readUInt16BE(i+j).toString(16));host=p.join(':');i+=16;}else throw 0;
headerDone=true;resp=Buffer.from([ver,0]);const raw=buf.slice(i);
remote=net.connect(port,host,()=>{if(raw.length)remote.write(raw);});
remote.on('data',(d)=>{if(ws.readyState!==1)return;if(resp){ws.send(Buffer.concat([resp,d]));resp=null;}else ws.send(d);});
remote.on('error',()=>ws.close());remote.on('close',()=>ws.close());
}catch{ws.close();}});
ws.on('close',()=>{if(remote)remote.destroy();});});
server.listen(process.env.PORT||10000);
