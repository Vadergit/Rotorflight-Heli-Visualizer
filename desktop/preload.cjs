const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('rotorflightDesktop',Object.freeze({
 platform:process.platform,
 discover:()=>ipcRenderer.invoke('rf:discover'),
 choose:()=>ipcRenderer.invoke('rf:choose'),
 inspect:()=>ipcRenderer.invoke('rf:inspect'),
 apply:patch=>ipcRenderer.invoke('rf:apply',patch),
 restore:()=>ipcRenderer.invoke('rf:restore'),
 launch:()=>ipcRenderer.invoke('rf:launch')
}));
