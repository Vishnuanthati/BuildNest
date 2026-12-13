'use client';

import {useLayoutEffect, useMemo, useRef} from 'react';
import {InstancedMesh, Matrix4} from 'three';
import {Design} from '@/lib/engine';

const finishes = {
  plaster: '#f1e5ce', stone: '#a59b89', oak: '#aa683b', bronze: '#413d37',
  glass: '#436578', interior: '#d6af84', rail: '#a1c5c8', foliage: '#566746',
  tile: '#c6baaa', shade: '#756e62',
};
type Finish = keyof typeof finishes;
type Piece = [number, number, number, number, number, number];

function buildResidence({width:w, depth:d, floors, stilt, style}: Design) {
  const batches = new Map<Finish, Piece[]>();
  function box(material:Finish, x:number, y:number, z:number, width:number, height:number, depth:number) {
    const pieces = batches.get(material) ?? [];
    pieces.push([x,y,z,width,height,depth]);
    batches.set(material,pieces);
  }
  // Work in metres vertically and footprint fractions horizontally. Balconies
  // and screens stay inside the same outer footprint used by the fit checker.
  const base = stilt ? 2.7 : 0;
  const terrace = style === 'linear';
  const split = terrace ? -.18 : .12;
  if (stilt) {
    for (const x of [-.44,.44]) for (const z of [-.44,0,.44])
      box('stone',x*w,1.35,z*d,.045*w,2.7,.045*d);
    box('stone',-.27*w,1.35,-.24*d,w*.34,2.7,d*.43);
  }
  for(let floor=0;floor<floors;floor++) {
    const y = base + floor*3.1;
    const left = split + .5;
    const right = .5 - split;
    const wing = (-.5+left/2)*w;
    const balcony = (split+right/2)*w;
    box('tile',0,y+.1,0,w,.2,d);
    box('plaster',0,y+1.56,-.11*d,w*.96,2.75,d*.74);
    box('stone',wing,y+1.56,.35*d,left*w*.97,2.75,.27*d);
    // Set the glazing into deep reveals and give each sliding panel a frame.
    for(const [cx,span,face] of [[wing,left*w*.74,.487*d],[balcony,right*w*.94,.266*d]]) {
      box('bronze',cx,y+1.55,face,span,2.47,d*.008);
      const panels = Math.max(2,Math.min(8,Math.round(span/1.45)));
      for(let i=0;i<panels;i++){
        const px=cx-span/2+span*(i+.5)/panels;
        box('glass',px,y+1.55,face+d*.005,span/panels*.955,2.32,d*.005);
        box('interior',px-span/panels*.36,y+1.56,face+d*.009,span/panels*.12,2.29,d*.002);
      }
    }
    // Timber brise-soleil screens the solid end of the projecting bay.
    for(let i=0;i<9;i++) box('oak',(-.486+i*.009)*w,y+1.56,.494*d,.005*w,2.73,.011*d);
    for(const side of [-1,1]) {
      for(let bay=0;bay<3;bay++) {
        const z=(-.34+bay*.205)*d;
        box('bronze',side*.482*w,y+1.62,z,.009*w,1.94,.148*d);
        box('glass',side*.488*w,y+1.62,z,.004*w,1.79,.138*d);
        box('bronze',side*.491*w,y+1.62,z,.003*w,1.79,.006*d);
        box('plaster',side*.49*w,y+2.65,z,.02*w,.1,.17*d);
      }
    }
    if(floor>0 || stilt) {
      box('rail',balcony,y+.72,.479*d,right*w*.94,.94,d*.007);
      box('bronze',balcony,y+1.21,.479*d,right*w*.96,.055,d*.009);
      for(let i=0;i<4;i++) box('bronze',(split+right*(.03+i*.31))*w,y+.7,.48*d,.008*w,1,d*.009);
    }
    box('stone',balcony,y+.42,.39*d,right*w*.43,.43,.085*d);
    for(let i=0;i<5;i++) box('foliage',balcony+right*w*(i-2)*.075,y+.71,.39*d,right*w*.084,.2+(i%2)*.13,.069*d);
    box('shade',0,y+2.93,0,w*.99,.09,d*.99);
    box('plaster',0,y+3.04,0,w,.16,d);
  }
  const roof=base+floors*3.1;
  for(const side of [-1,1]) {
    box('plaster',side*w*.49,roof+.26,0,.02*w,.48,d);
    box('plaster',0,roof+.26,side*d*.49,w,.48,.02*d);
  }
  for(const x of [-.39,.05]) for(const z of [-.35,.08])
    box('bronze',w*x,roof+.42,d*z,.012*w,.82,.012*d);
  for(let i=0;i<12;i++) box('oak',w*(-.40+i*.042),roof+.85,-.135*d,.019*w,.09,.47*d);
  return batches;
}

function FinishBatch({finish,pieces}:{finish:Finish;pieces:Piece[]}) {
  const mesh=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    if(!mesh.current) return;
    const matrix=new Matrix4();
    pieces.forEach(([x,y,z,w,h,d],i)=>{
      matrix.makeScale(w,h,d).setPosition(x,y,z);
      mesh.current!.setMatrixAt(i,matrix);
    });
    mesh.current.instanceMatrix.needsUpdate=true;
    mesh.current.computeBoundingSphere();
  },[pieces]);
  const glass=finish==='glass'||finish==='rail';
  return <instancedMesh ref={mesh} args={[undefined,undefined,pieces.length]} castShadow={!glass} receiveShadow>
    <boxGeometry/>
    <meshStandardMaterial color={finishes[finish]} roughness={glass?.18:.76} metalness={glass?.32:.04}
      transparent={finish==='rail'} opacity={finish==='rail'?.48:1} depthWrite={finish!=='rail'}/>
  </instancedMesh>;
}

export function Residence({design}:{design:Design}) {
  const batches=useMemo(()=>buildResidence(design),[design]);
  return <>{Array.from(batches,([finish,pieces])=><FinishBatch key={finish} finish={finish} pieces={pieces}/>)}</>;
}
