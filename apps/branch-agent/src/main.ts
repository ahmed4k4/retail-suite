import {app, BrowserWindow, Tray, Menu, nativeImage} from 'electron';import path from 'node:path';import './server.js';
let win:BrowserWindow|undefined;let tray:Tray|undefined;
function createWindow(){win=new BrowserWindow({width:1440,height:900,minWidth:1050,minHeight:680,show:false,autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false}});win.loadURL('http://127.0.0.1:4317/health');win.once('ready-to-show',()=>win?.show());win.on('close',e=>{if(tray){e.preventDefault();win?.hide()}})}
app.whenReady().then(()=>{createWindow();tray=new Tray(nativeImage.createEmpty());tray.setToolTip('Retail Suite Branch');tray.setContextMenu(Menu.buildFromTemplate([{label:'فتح نقطة البيع',click:()=>win?.show()},{label:'إغلاق البرنامج',click:()=>{tray?.destroy();app.quit()}}]));});
app.on('window-all-closed',()=>{});
