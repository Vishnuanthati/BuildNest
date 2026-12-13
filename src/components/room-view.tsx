'use client';
import {Canvas} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Component,ReactNode} from 'react';
import {Solid,Furniture} from './room-furniture';
import {Listing} from '@/lib/data';
import {Html} from '@react-three/drei';

class Boundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<p>3D rendering is unavailable. Use the floor plan or property list.</p>:this.props.children}
}
function Block({size,at,color}:{size:[number,number,number];at:[number,number,number];color:string}){
 return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color}/></mesh>
}
interface RoomProps {
 name:string; width:number; depth:number; colors:readonly string[]; wall:string;
 stone:boolean; furnished:boolean; evening:boolean; eyeLevel:boolean;
}
export default function RoomView({name,width:w,depth:d,colors,wall,stone,furnished,evening,eyeLevel}:RoomProps){
 const span=Math.max(w,d,3);
 const target:[number,number,number]=eyeLevel?[0,1.15,-d*.25]:[0,.82,0];
 const camera:[number,number,number]=eyeLevel?[w*.33,1.58,d*.46]:[span*.92,span*.84+1,span*1.12];
 const planks=Math.min(24,Math.max(4,Math.ceil(w/(stone?.65:.25))));
 const floorColors=stone?['#cdc5b8','#d7cfc1','#c9c2b9']:['#c69d76','#bc926c','#cea987'];
 const dark='#47443e', wood=colors[2];
 return <div className="room-canvas" aria-label={name+' furnished concept viewer'}><Boundary>
 <Canvas key={String(eyeLevel)+name+w+d} frameloop="demand" dpr={[1,1.5]} shadows camera={{position:camera,fov:eyeLevel?74:40,near:.025,far:span*12}}>
 <color attach="background" args={[evening?'#353c42':'#ede7dc']}/>
 <hemisphereLight args={[evening?'#c8c4da':'#fff6e1','#ae9384',evening?.85:1.65]}/>
 <directionalLight position={[w*.45,6,d*.4]} intensity={evening?.48:2.2} color="#fff0d5" castShadow shadow-normalBias={.025}/>
 <pointLight position={[-w*.22,2.35,-d*.15]} color="#ffce89" intensity={evening?18:3} distance={span*2}/>
 <Solid at={[0,-.09,0]} size={[w,.16,d]} color={dark}/>
 {Array.from({length:planks},(_,i)=><Solid key={i} at={[(i+.5)*w/planks-w/2,0,0]} size={[w/planks*.989,.045,d]} color={floorColors[i%3]}/>)}
 <Solid at={[-w/2,1.38,0]} size={[.08,2.76,d]} color={wall}/>
 <Solid at={[0,1.38,-d/2]} size={[w,2.76,.08]} color={wall}/>
 <Solid at={[-w/2+.05,.10,0]} size={[.05,.16,d]} color={wood}/>
 <Solid at={[0,.10,-d/2+.05]} size={[w,.16,.05]} color={wood}/>
 <Solid at={[-w/2+.058,1.75,-d*.035]} size={[.06,1.32,d*.52]} color={dark}/>
 <Solid at={[-w/2+.092,1.75,-d*.035]} size={[.022,1.21,d*.49]} color={evening?'#677888':'#b9d6da'}/>
 <Solid at={[-w/2+.11,1.75,-d*.035]} size={[.025,1.24,d*.012]} color={dark}/>
 <Solid at={[-w/2+.135,1.07,-d*.035]} size={[.22,.08,d*.55]} color={wood}/>
 {furnished&&<Furniture name={name} w={w} d={d} accent={colors[1]} wood={wood}/>}
 <OrbitControls target={target} enableDamping minDistance={.25} maxDistance={span*3} maxPolarAngle={Math.PI/2.04}/>
 </Canvas></Boundary></div>
}
export function DevelopmentScene({data,onOpen}:{data:Listing[];onOpen:(p:Listing)=>void}){
 const span=Math.max(14,data.length*5);
 return <div style={{height:350}}><Boundary><Canvas key={span} camera={{position:[span*.45,span*.95,span],fov:42}}>
 <ambientLight intensity={2}/><directionalLight position={[8,12,6]} intensity={2}/>
 <Block at={[0,-.2,0]} size={[span+4,.3,12]} color="#a8c4aa"/><Block at={[0,.02,3.5]} size={[span+4,.12,2.4]} color="#627185"/>
 {data.map((p,i)=><group key={p.id} position={[(i-(data.length-1)/2)*5,0,-1]}><mesh onClick={()=>onOpen(p)}><boxGeometry args={[4.6,.35,6]}/><meshStandardMaterial color={p.status==='Sold'?'#a3aab4':p.status==='Reserved'?'#e4bc80':'#77b3a0'}/></mesh><Html center position={[0,.5,0]}><button style={{background:'white',borderRadius:6,fontSize:11,whiteSpace:'nowrap',padding:4}} onClick={()=>onOpen(p)}>{p.name.split(' · ')[0]}<br/>{p.status}</button></Html></group>)}
 <Html position={[0,.2,4.4]} center>Road</Html><Html position={[-span/2,1,-5]}>↑ N</Html><OrbitControls maxPolarAngle={Math.PI/2.2}/></Canvas></Boundary></div>
}
