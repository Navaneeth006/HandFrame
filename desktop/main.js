
const {app,BrowserWindow,Menu,session}=require("electron");
const path=require("path"),http=require("http"),fs=require("fs");
let server,win;const root=path.resolve(__dirname,"../web");
const mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".wasm":"application/wasm",".task":"application/octet-stream"};
function serve(){return new Promise((resolve,reject)=>{server=http.createServer((req,res)=>{let p;try{p=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname)}catch{return res.writeHead(400).end()}
const f=path.normalize(path.join(root,p==="/"?"index.html":p));if(!f.startsWith(root))return res.writeHead(403).end();
fs.readFile(f,(e,d)=>{if(e)return res.writeHead(404).end("Not found");res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream","Cache-Control":"no-store"});res.end(d)})});
server.on("error",reject);server.listen(0,"127.0.0.1",()=>resolve(server.address().port))})}
async function create(){const port=await serve();win=new BrowserWindow({width:1440,height:900,minWidth:1000,minHeight:650,title:"HandFrame",backgroundColor:"#07090d",autoHideMenuBar:true,webPreferences:{contextIsolation:true,sandbox:true,backgroundThrottling:false}});await win.loadURL(`http://127.0.0.1:${port}/`);win.on("closed",()=>win=null)}
app.whenReady().then(async()=>{Menu.setApplicationMenu(null);session.defaultSession.setPermissionRequestHandler((wc,p,cb)=>cb(p==="media"||p==="camera"||p==="microphone"));await create();app.on("activate",()=>{if(!BrowserWindow.getAllWindows().length)create()})});
app.on("window-all-closed",()=>{if(server)server.close();if(process.platform!=="darwin")app.quit()});app.on("before-quit",()=>server&&server.close());
