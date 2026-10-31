'use strict';
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.CLASSCONNECT_ADMIN_PASSWORD || '';
const adminTokens = new Set();
function isAdmin(req){ const h=String(req.headers.authorization||''); const token=h.startsWith('Bearer ')?h.slice(7):''; return Boolean(token && adminTokens.has(token)); }
function requireAdmin(req,res,next){ if(!isAdmin(req)) return res.status(401).json({error:'Admin access required. Sign in with the admin password.'}); next(); }
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(ROOT, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'state.json');
fs.mkdirSync(DATA_DIR, { recursive: true }); fs.mkdirSync(UPLOAD_DIR, { recursive: true });
let state = {};
try { state = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { state = {}; }
function persist(){ const tmp=DB_FILE+'.tmp'; fs.writeFileSync(tmp, JSON.stringify(state,null,2)); fs.renameSync(tmp,DB_FILE); }
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({limit:'1mb'}));
app.use(rateLimit({windowMs:60*1000, limit:180, standardHeaders:true, legacyHeaders:false}));
app.use('/uploads', express.static(UPLOAD_DIR, { fallthrough:false, maxAge:'1h', setHeaders(res){res.setHeader('X-Content-Type-Options','nosniff');} }));
app.get('/api/health', (req,res)=>res.json({ok:true, service:'ClassConnect', storage:'persistent JSON file', adminConfigured:Boolean(ADMIN_PASSWORD), now:Date.now()}));
app.post('/api/admin/login',(req,res)=>{
  if(!ADMIN_PASSWORD) return res.status(503).json({error:'Admin password is not configured. Set CLASSCONNECT_ADMIN_PASSWORD before starting the server.'});
  const supplied=String((req.body||{}).password||'');
  const a=Buffer.from(supplied), b=Buffer.from(ADMIN_PASSWORD);
  if(a.length!==b.length || !crypto.timingSafeEqual(a,b)) return res.status(401).json({error:'Incorrect admin password.'});
  const token=crypto.randomBytes(32).toString('hex'); adminTokens.add(token);
  res.json({ok:true,token});
});
app.post('/api/admin/logout',requireAdmin,(req,res)=>{const token=String(req.headers.authorization||'').slice(7);adminTokens.delete(token);res.json({ok:true});});
app.post('/api/admin/suggestions/:id/approve',requireAdmin,(req,res)=>{
  const id=Number(req.params.id); const list=Array.isArray(state.cc_clean_suggestions)?state.cc_clean_suggestions:[]; const item=list.find(s=>Number(s.id)===id);
  if(!item) return res.status(404).json({error:'Suggestion not found.'});
  if(item.status==='approved') return res.json({ok:true,alreadyApproved:true});
  item.status='approved'; item.approvedAt=Date.now();
  const resources=Array.isArray(state.cc_clean_resources)?state.cc_clean_resources:[];
  if(!resources.some(r=>Number(r.id)===id)) resources.push({id:item.id,subject:item.subject,category:item.category,module:item.module||"Module 1",title:item.title,fileName:item.fileName,size:item.size,url:item.url,createdAt:item.createdAt});
  state.cc_clean_resources=resources; state.cc_clean_suggestions=list; persist(); res.json({ok:true});
});
app.post('/api/admin/suggestions/:id/reject',requireAdmin,(req,res)=>{
  const id=Number(req.params.id); const list=Array.isArray(state.cc_clean_suggestions)?state.cc_clean_suggestions:[];
  if(!list.some(s=>Number(s.id)===id)) return res.status(404).json({error:'Suggestion not found.'});
  state.cc_clean_suggestions=list.filter(s=>Number(s.id)!==id); persist(); res.json({ok:true});
});

// Live doubt sessions: lightweight WebRTC signaling (single Render instance).
const liveRooms = new Map();
function roomFor(id){const key=String(id);if(!liveRooms.has(key))liveRooms.set(key,{host:null,participants:new Map(),signals:new Map(),status:'live',createdAt:Date.now()});return liveRooms.get(key)}
app.post('/api/live/:doubtId/start',(req,res)=>{const id=String(req.params.doubtId),peer=String(req.body.peerId||'');if(!peer)return res.status(400).json({error:'Missing participant id'});const room=roomFor(id);room.host=peer;room.status='live';room.createdAt=Date.now();room.participants.set(peer,{joinedAt:Date.now(),host:true});res.json({ok:true,roomId:id,host:true})});
app.post('/api/live/:doubtId/join',(req,res)=>{const id=String(req.params.doubtId),peer=String(req.body.peerId||'');if(!peer)return res.status(400).json({error:'Missing participant id'});const room=liveRooms.get(id);if(!room||room.status!=='live'||!room.host)return res.status(404).json({error:'This session is not live.'});room.participants.set(peer,{joinedAt:Date.now(),host:false});res.json({ok:true,roomId:id,hostId:room.host})});
app.get('/api/live/:doubtId/peers',(req,res)=>{const room=liveRooms.get(String(req.params.doubtId));if(!room||room.status!=='live')return res.json({peers:[],status:'ended'});res.json({peers:[...room.participants.keys()].filter(x=>x!==String(req.query.peerId)),hostId:room.host,status:room.status})});
app.post('/api/live/:doubtId/signal',(req,res)=>{const id=String(req.params.doubtId),from=String(req.body.from||''),to=String(req.body.to||''),type=String(req.body.type||''),payload=req.body.payload;if(!from||!to||!type)return res.status(400).json({error:'Invalid signaling message'});const room=liveRooms.get(id);if(!room||room.status!=='live')return res.status(404).json({error:'Session is not live'});if(!room.participants.has(from)||!room.participants.has(to))return res.status(403).json({error:'Participant is not in this session'});const q=room.signals.get(to)||[];q.push({from,type,payload,at:Date.now()});room.signals.set(to,q.slice(-100));res.json({ok:true})});
app.get('/api/live/:doubtId/signals',(req,res)=>{const room=liveRooms.get(String(req.params.doubtId)),peer=String(req.query.peerId||'');if(!room||!peer)return res.json({signals:[]});const q=room.signals.get(peer)||[];room.signals.set(peer,[]);res.json({signals:q,status:room.status})});
app.post('/api/live/:doubtId/end',(req,res)=>{const room=liveRooms.get(String(req.params.doubtId));if(room){room.status='ended';room.endedAt=Date.now();}res.json({ok:true})});
app.post('/api/live/:doubtId/leave',(req,res)=>{const room=liveRooms.get(String(req.params.doubtId)),peer=String(req.body.peerId||'');if(room){room.participants.delete(peer);room.signals.delete(peer);if(room.host===peer){room.status='ended';room.endedAt=Date.now();}}res.json({ok:true})});

app.get('/api/state', (req,res)=>res.json(state));
const allowedKeys = new Set(['cc_clean_doubts','cc_clean_assignments','cc_clean_resources','cc_clean_session_notices','cc_saved_explanations','cc_active_teaching_session','cc_clean_suggestions']);
app.put('/api/state/:key', (req,res)=>{
  const key=req.params.key;
  if(!allowedKeys.has(key)) return res.status(400).json({error:'State key not allowed'});
  if(!Object.prototype.hasOwnProperty.call(req.body||{},'value')) return res.status(400).json({error:'Missing value'});
  const value=req.body.value;
  if(!Array.isArray(value) && (value===null || typeof value!=='object')) return res.status(400).json({error:'Value must be an object or array'});
  if(JSON.stringify(value).length>2_000_000) return res.status(413).json({error:'State value too large'});
  if(key==='cc_clean_resources' && !isAdmin(req)) return res.status(401).json({error:'Only an administrator can publish class resources.'});
  if(key==='cc_clean_assignments' && !isAdmin(req)) {
    const previous=Array.isArray(state[key])?state[key]:[];
    const added=Array.isArray(value)?value.filter(x=>!previous.some(old=>Number(old.id)===Number(x.id))):[];
    const unchanged=Array.isArray(value) && previous.every(old=>value.some(x=>Number(x.id)===Number(old.id) && JSON.stringify(x)===JSON.stringify(old)));
    if(!unchanged || added.length!==1 || added[0].kind!=='solutions') return res.status(401).json({error:'Only admins can publish assignment questions. Students may add anonymous solutions.'});
  }
  if(key==='cc_clean_suggestions' && !isAdmin(req)) {
    const previous=Array.isArray(state[key])?state[key]:[];
    const added=Array.isArray(value)?value.filter(x=>!previous.some(old=>Number(old.id)===Number(x.id))):[];
    const unchanged=Array.isArray(value) && previous.every(old=>value.some(x=>Number(x.id)===Number(old.id) && JSON.stringify(x)===JSON.stringify(old)));
    if(!unchanged || added.length!==1 || added[0].status!=='pending') return res.status(401).json({error:'Students can only submit a new pending suggestion. Admin access is required to change the review queue.'});
  }
  state[key]=value; persist(); res.json({ok:true,key});
});
const storage=multer.diskStorage({destination:(req,file,cb)=>cb(null,UPLOAD_DIR),filename:(req,file,cb)=>{
  const ext=path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g,'').slice(0,10);
  cb(null,Date.now()+'-'+crypto.randomBytes(8).toString('hex')+ext);
}});
const upload=multer({storage,limits:{fileSize:150*1024*1024,files:1},fileFilter:(req,file,cb)=>{
  const ext=path.extname(file.originalname).toLowerCase();
  const allowed=new Set(['.pdf','.png','.jpg','.jpeg','.webp','.ppt','.pptx','.doc','.docx','.txt','.java','.c','.cpp','.zip','.webm']);
  if(!allowed.has(ext)) return cb(new Error('File type not allowed.')); cb(null,true);
}});

app.delete('/api/admin/resources/:id',requireAdmin,(req,res)=>{
  const id=Number(req.params.id); let removed=0;
  for(const key of ['cc_clean_resources','cc_clean_assignments','cc_clean_suggestions']){
    const arr=Array.isArray(state[key])?state[key]:[]; const matches=arr.filter(x=>Number(x.id)===id);
    for(const item of matches){ if(item.url && item.url.startsWith('/uploads/')){ const name=decodeURIComponent(item.url.split('/').pop()); const target=path.join(UPLOAD_DIR,path.basename(name)); try{fs.unlinkSync(target)}catch(e){if(e.code!=='ENOENT')throw e;} } }
    const next=arr.filter(x=>Number(x.id)!==id); removed+=arr.length-next.length; state[key]=next;
  }
  if(!removed)return res.status(404).json({error:'Uploaded item not found.'}); persist(); res.json({ok:true,removed});
});
app.delete('/api/doubts/:id',(req,res)=>{
  const id=Number(req.params.id), list=Array.isArray(state.cc_clean_doubts)?state.cc_clean_doubts:[];
  const item=list.find(x=>Number(x.id)===id); if(!item)return res.status(404).json({error:'Doubt not found.'});
  if(!isAdmin(req)){ const owner=String((req.body||{}).ownerId||''); if(!owner || owner!==String(item.ownerId||''))return res.status(403).json({error:'You can delete only your own doubt.'}); }
  state.cc_clean_doubts=list.filter(x=>Number(x.id)!==id); persist(); res.json({ok:true});
});

app.post('/api/upload', upload.single('file'), (req,res)=>{
  if(!req.file) return res.status(400).json({error:'Choose a file'});
  res.status(201).json({ok:true,fileName:req.file.originalname,size:req.file.size,url:'/uploads/'+encodeURIComponent(req.file.filename)});
});
// Serve only the public front-end files. Do not expose server.js, package files, or data/ via express.static(ROOT).
app.get('/', (req,res)=>res.sendFile(path.join(ROOT,'index.html')));
app.get('/index.html', (req,res)=>res.sendFile(path.join(ROOT,'index.html')));
app.get('/style.css', (req,res)=>res.sendFile(path.join(ROOT,'style.css')));
app.get('/script.js', (req,res)=>res.sendFile(path.join(ROOT,'script.js')));
app.get('*',(req,res)=>res.sendFile(path.join(ROOT,'index.html')));
app.use((err,req,res,next)=>{ if(err instanceof multer.MulterError) return res.status(err.code==='LIMIT_FILE_SIZE'?413:400).json({error:err.message}); console.error(err); res.status(400).json({error:err.message||'Request failed'}); });
app.listen(PORT,()=>console.log(`ClassConnect running at http://localhost:${PORT}`));
