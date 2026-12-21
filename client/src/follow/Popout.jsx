import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';

export function useWindows() {
  const windows=useRef(new Map());
  const [,refresh]=useState(0);
  const [blocked,warn]=useState(false);
  function dock(id) {
    const win=windows.current.get(id);
    if(!win) return;
    windows.current.delete(id);
    if(!win.closed) win.close();
    refresh(n=>n+1);
  }
  function pop(id,title) {
    const win=window.open('','_blank','popup,width=520,height=640');
    warn(!win);
    if(!win) return;
    win.document.title=title+' · Story notebook';
    document.querySelectorAll('head style,head link[rel="stylesheet"]').forEach(el=>
      win.document.head.append(el.cloneNode(true)));
    const host=win.document.createElement('div');
    host.id='root';
    win.document.body.append(host);
    windows.current.set(id,win);
    win.addEventListener('pagehide',()=>{
      if(windows.current.get(id)===win) {
        windows.current.delete(id);
        refresh(n=>n+1);
      }
    });
    refresh(n=>n+1);
  }
  useEffect(()=>{
    const close=()=>{for(const win of windows.current.values()) win.close();windows.current.clear();};
    window.addEventListener('pagehide',close);
    return ()=>{window.removeEventListener('pagehide',close);close();};
  },[]);
  return {pop,dock,blocked,windows:windows.current};
}

export function Popout({win,title,dock,close,children}) {
  return createPortal(<section className="tile detached">
    <header className="tilebar"><strong>{title}</strong><span>
      <button onClick={dock}>Dock</button><button onClick={close}>Close</button>
    </span></header>
    <div className="tilebody">{children}</div>
  </section>,win.document.getElementById('root'));
}
