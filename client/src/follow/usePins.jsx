import {useState,useMemo} from 'react';
import {Popout,useWindows} from './Popout.jsx';
import {rid} from '../lib/rid.js';
import {sourceCSS} from './TileStyle.jsx';
import FollowTile from './FollowTile.jsx';
import {questsAt,questHistory} from './quests.js';
import './follow.css';

const key=import.meta.env.VITE_DEMO_AT ? 'lsg.demo.spans.v1' : 'lsg.follow.v1';
const initial=() => {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) return saved;
  } catch {}
  return import.meta.env.VITE_DEMO_AT ? [{id:'example',kind:'quests',title:'Quests',inherit:true}] : [];
};

export function usePins(s,jump) {
  const {pop,dock,windows,blocked}=useWindows();
  const [pins,set]=useState(initial);
  const [error,warn]=useState(false);
  const rows=useMemo(() => questHistory(s.story.events),[s.story.events]);
  const quests=useMemo(() => questsAt(rows,s.cursor),[rows,s.cursor]);
  function save(next) {
    set(next);
    try {localStorage.setItem(key,JSON.stringify(next));warn(false);} catch {warn(true);}
  }
  const patch=(id,data)=>save(pins.map(x=>x.id===id ? {...x,...data} : x));
  function reopen(p) {
    save([{...p,closed:false},...pins.filter(x=>x!==p)]);
  }
  function add(pin) {
    const type=s.graph.nodes.find(n => n.id===pin.owner)?.type ??
      s.story.entities.find(e => e.id===pin.owner)?.type;
    save([{...pin,id:rid('tile-'),inherit:true,source:sourceCSS(type,s.story.types)},...pins]);
  }
  const panes={}, detached=[];
  for(const p of pins) {
    if(p.closed) continue;
    const win=windows.get(p.id);
    const close=()=>{dock(p.id);patch(p.id,{closed:true});};
    const node=<FollowTile key={p.id} pin={p.source ? p : {...p,source:sourceCSS(null,s.story.types)}}
      patch={data=>patch(p.id,data)} {...{s,jump,rows,quests,add}} />;
    if(win && !win.closed) {
      detached.push(<Popout key={p.id} win={win} title={p.title} dock={()=>dock(p.id)} close={close}>{node}</Popout>);
    } else panes[p.id]={title:p.title,remove:close,pop:()=>pop(p.id,p.title),node};
  }
  return {panes,add,quests,error,blocked,detached,closed:pins.filter(p=>p.closed),reopen,
    floating:pins.filter(p=>windows.has(p.id)),dock};
}
