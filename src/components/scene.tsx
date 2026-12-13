'use client';
import {Canvas} from '@react-three/fiber';
import {OrbitControls,ContactShadows,Grid} from '@react-three/drei';
import {Residence} from './residence';
import {Component,Suspense} from 'react';
import {Design,Feasibility,geometry,fit} from '@/lib/engine';
function Block({position,scale,color}:{position:[number,number,number];scale:[number,number,number];color:string}){return <mesh position={position} castShadow receiveShadow><boxGeometry args={scale}/><meshStandardMaterial color={color} roughness={.75}/></mesh>}
function House({design,result}:{design:Design;result:Feasibility}){const g=geometry(result,design);
return <group position={[g.x+g.width/2-result.width/2,.12,g.y+g.depth/2-result.depth/2]} rotation={[0,design.rotation*Math.PI/180,0]}>
  <Residence design={design}/>
</group>}
function Tree({x,z}:{x:number;z:number}) {
  return <group position={[x,0,z]}>
    <mesh position={[0,1.05,0]} castShadow><cylinderGeometry args={[.075,.13,2.1,9]}/><meshStandardMaterial color="#786349"/></mesh>
    {[[0,2.6,0,1.04],[-.5,2.08,.12,.69],[.49,2.28,.17,.77],[.05,2.09,-.47,.71]].map(([cx,y,cz,r],i)=>
      <mesh key={i} position={[cx,y,cz]} scale={[r,r*1.18,r]} castShadow>
        <icosahedronGeometry args={[1,1]}/><meshStandardMaterial color={['#738358','#748254','#839264','#596e4c'][i]} flatShading/>
      </mesh>)}
  </group>
}
class SceneBoundary extends Component<{children:React.ReactNode},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true}}render(){return this.state.error?<div className="scene-fallback">3D is unavailable on this device. Open the 2D plan in Building Studio.</div>:this.props.children}}
export default function Scene({result,design,top=false,frontage='South',presentation=false}:{result:Feasibility;design:Design;top?:boolean;frontage?:string;presentation?:boolean}){const bad=fit(result,design)==='Exceeds Checked Limits';const height=geometry(result,design).height;
const span=Math.max(result.width,result.depth,design.width,design.depth,height,8);
const targetY=presentation?height*.44:height*.29;
return <SceneBoundary><Canvas frameloop="demand" shadows camera={{position:top?[0,span*2,.01]:[span*.94,span*(presentation?.65:1.05),span*1.42],fov:37,far:Math.max(300,span*10)}} dpr={[1,1.5]}><color attach="background" args={['#e9e5db']}/><hemisphereLight args={["#fff7e5","#a99e8f",1.65]}/><directionalLight position={[12,22,12]} intensity={2.6} shadow-normalBias={.045} shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} castShadow shadow-mapSize={[1024,1024]}/><Suspense fallback={null}><group><Block position={[0,-.17,0]} scale={[result.width,.35,result.depth]} color="#a2ac85"/><Block position={[0,-.14,result.depth/2+2]} scale={[result.width+9,.25,3.8]} color="#767571"/>{[-6,-3,0,3,6].map(x=><Block key={x} position={[x,.001,result.depth/2+2]} scale={[1.5,.015,.09]} color="#fbfaf3"/>)}{!presentation&&result.footprint!==undefined&&<mesh position={[0,.025,(result.rear!-result.front!)/2]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[result.buildWidth,result.buildDepth]}/><meshStandardMaterial color={bad?'#e7b4a6':'#99d3c4'} transparent opacity={.8}/></mesh>}{!presentation&&result.maxHeight!==undefined&&<mesh position={[0,result.maxHeight/2,(result.rear!-result.front!)/2]}><boxGeometry args={[result.buildWidth,result.maxHeight,result.buildDepth]}/><meshBasicMaterial color="#348b83" wireframe transparent opacity={.22}/></mesh>}<House design={design} result={result}/>{[-1,1].map(s=><Tree key={s} x={s*(result.width/2-.45)} z={-result.depth/2+.5}/>)}<group position={[-result.width/2-2,.05,-result.depth/2]} rotation={[0,({South:0,North:Math.PI,East:-Math.PI/2,West:Math.PI/2} as Record<string,number>)[frontage]??0,0]}><Block position={[0,0,0]} scale={[.08,.05,1.5]} color="#294e62"/><mesh position={[0,0,-.95]} rotation={[-Math.PI/2,0,0]}><coneGeometry args={[.25,.5,3]}/><meshStandardMaterial color="#294e62"/></mesh></group></group><ContactShadows position={[0,-.36,0]} frames={1} key={JSON.stringify(design)} opacity={.34} scale={Math.max(65,span*2)} blur={2} far={30}/><Grid position={[0,-.4,0]} args={[80,80]} cellSize={1} cellThickness={.4} cellColor="#d1cabd" sectionColor="#c0b8ab" sectionSize={5} fadeDistance={65}/></Suspense><OrbitControls key={String(top)} makeDefault enablePan target={[0,targetY,0]} minDistance={span*.32} maxDistance={span*4} enableDamping maxPolarAngle={Math.PI/2.1}/></Canvas></SceneBoundary>}
