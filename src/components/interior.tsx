'use client';
import {useState} from 'react';
import dynamic from 'next/dynamic';
import {Design} from '@/lib/engine';

const RoomView=dynamic(()=>import('./room-view'),{ssr:false,loading:()=><p role="status" className="room-canvas">Preparing the room view…</p>});
export const palettes={Coastal:['#dbeae8','#76550F','#bf926b'],Terracotta:['#f6e2d1','#a7543d','#634c42'],Nordic:['#edece6','#6c7867','#b69a76']} as const;
const wallColors={Ivory:'#efe7d7',Clay:'#ce9983',Sage:'#b2baa4'};
export function Interior({design,onChange}:{design:Design;onChange?:(value:Design)=>void}){
  const [level,setLevel]=useState(0),[room,setRoom]=useState(0);
  const [view,setView]=useState<'Floor plan'|'3D cutaway'|'Eye level'>('3D cutaway');
  const [evening,setEvening]=useState(false);
  const floor=Math.min(level,design.floors-1);
  const bedrooms=Array.from({length:design.bedrooms},(_,i)=>i).filter(i=>i%design.floors===floor);
  const split=design.openLiving===false?.5:.62;
  const rear=bedrooms.length?bedrooms.map(i=>'Bedroom '+(i+1)):['Flex room'];
  const rooms=[
    {name:floor===0?'Living':'Family lounge',x:0,y:0,w:split,h:.58},
    {name:floor===0?'Kitchen':'Study',x:split,y:0,w:1-split,h:.34},
    {name:'Bath',x:split,y:.34,w:1-split,h:.24},
    ...rear.map((name,i)=>({name,x:i/rear.length,y:.58,w:1/rear.length,h:.42}))
  ];
  const selected=Math.min(room,rooms.length-1),current=rooms[selected];
  const scheme=design.palette??'Coastal',colors=palettes[scheme];
  const wall=design.wallFinish&&design.wallFinish!=='Palette'?wallColors[design.wallFinish]:colors[0];
  const width=current.w*design.width,depth=current.h*design.depth;
  const floorName=(i:number)=>i===0&&!design.stilt?'Ground floor':'Floor '+(i+(design.stilt?1:0));
  const scale=440/Math.max(design.width,design.depth);
  const planW=design.width*scale,planD=design.depth*scale;
  return <section className="design-panel interior">
    <h3>Interior design</h3><p className="muted">Explore each room in your concept. Dimensions are indicative and exclude wall thickness and circulation.</p>
    <div className="form-grid">
      <label>Floor<select value={floor} onChange={e=>{setLevel(+e.target.value);setRoom(0)}}>{Array.from({length:design.floors},(_,i)=><option key={i} value={i}>{floorName(i)}</option>)}</select></label>
      <label>Room<select value={selected} onChange={e=>setRoom(+e.target.value)}>{rooms.map((r,i)=><option key={r.name} value={i}>{r.name}</option>)}</select></label>
    </div>
    <div className="interior-toolbar" role="group" aria-label="Interior view">{(['Floor plan','3D cutaway','Eye level'] as const).map(mode=><button key={mode} aria-pressed={view===mode} onClick={()=>setView(mode)}>{mode}</button>)}</div>
    <div className="interior-stage">
      {view==='Floor plan'?<svg viewBox={`-4 -4 ${planW+8} ${planD+8}`} role="img" aria-label={'Concept room plan, '+floorName(floor)}>{rooms.map((r,i)=><g key={r.name} onClick={()=>setRoom(i)}>
        <rect x={r.x*planW} y={r.y*planD} width={r.w*planW} height={r.h*planD} fill={i===selected?colors[0]:'#faf7ef'} stroke={colors[1]} strokeWidth="1.5"/>
        <text x={(r.x+r.w/2)*planW} y={(r.y+r.h/2)*planD} textAnchor="middle" fontSize={Math.min(13,r.w*planW/6,r.h*planD*.40)}>{r.name}</text>
      </g>)}</svg>:<RoomView name={current.name} width={width} depth={depth} colors={colors} wall={wall} stone={design.floorFinish==='Stone'} furnished={design.furnished!==false} evening={evening} eyeLevel={view==='Eye level'}/>}
      <div className="room-caption"><div><strong>{current.name}</strong><small>{floorName(floor)} · {width.toFixed(1)} × {depth.toFixed(1)} m</small></div>
      <button className="button secondary" onClick={()=>setRoom((selected+1)%rooms.length)}>Next room →</button></div>
    </div>
    {view!=='Floor plan'&&<div className="interior-light"><span>Drag to orbit · Scroll or pinch to zoom</span><label>Lighting<select value={evening?'Evening':'Daylight'} onChange={e=>setEvening(e.target.value==='Evening')}><option>Daylight</option><option>Evening</option></select></label></div>}
    {onChange&&<fieldset className="interior-finishes"><legend>Design finishes</legend><div className="form-grid">
      <label>Material palette<select value={scheme} onChange={e=>onChange({...design,palette:e.target.value as Design['palette']})}>{Object.keys(palettes).map(p=><option key={p}>{p}</option>)}</select></label>
      <label>Wall colour<select value={design.wallFinish??'Palette'} onChange={e=>onChange({...design,wallFinish:e.target.value as Design['wallFinish']})}>{['Palette',...Object.keys(wallColors)].map(v=><option key={v}>{v}</option>)}</select></label>
      <label>Floor finish<select value={design.floorFinish??'Oak'} onChange={e=>onChange({...design,floorFinish:e.target.value as Design['floorFinish']})}><option>Oak</option><option>Stone</option></select></label>
      <label>Furniture<select value={design.furnished===false?'Empty':'Furnished'} onChange={e=>onChange({...design,furnished:e.target.value==='Furnished'})}><option>Furnished</option><option>Empty</option></select></label>
      <label>Living area layout<select value={design.openLiving===false?'compact':'open'} onChange={e=>onChange({...design,openLiving:e.target.value==='open'})}><option value="open">Open living</option><option value="compact">Compact living</option></select></label>
    </div></fieldset>}
  </section>;
}
