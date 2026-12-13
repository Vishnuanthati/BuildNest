import {RoundedBox} from '@react-three/drei';

type Dimensions = [number,number,number];
export function Solid({at,size,color,soft=false}:{at:Dimensions;size:Dimensions;color:string;soft?:boolean}) {
  const surface=<meshStandardMaterial color={color} roughness={.72}/>;
  if(soft) return <RoundedBox args={size} position={at} radius={Math.min(.08,...size.map(n=>n*.19))} smoothness={2} castShadow receiveShadow>{surface}</RoundedBox>;
  return <mesh position={at} castShadow receiveShadow><boxGeometry args={size}/>{surface}</mesh>;
}
export function Furniture({name,w,d,accent,wood}:{name:string;w:number;d:number;accent:string;wood:string}){
  const block=(x:number,y:number,z:number,a:number,b:number,c:number,color:string,soft=false)=>
    <Solid at={[x*w,y,z*d]} size={[a*w,b,c*d]} color={color} soft={soft}/>;
  const fabric='#f4ebdc', metal='#363a39';
  if(name.startsWith('Bedroom')) return <>
    {block(0,.21,-.11,.55,.34,.58,wood)}{block(0,.47,-.11,.54,.23,.56,fabric,true)}
    {block(0,.7,-.409,.65,1.12,.045,accent,true)}
    {[-1,1].map(side=><group key={side}>
      {block(side*.135,.63,-.30,.22,.13,.13,'#fff8ed',true)}
      {block(side*.37,.26,-.32,.13,.44,.16,wood)}
      {block(side*.37,.60,-.32,.085,.24,.085,fabric,true)}
    </group>)}
    {block(0,.60,.025,.55,.06,.28,accent,true)}
  </>;
  if(name==='Kitchen') return <>
    {block(0,.44,-.32,.9,.86,.23,wood)}{block(0,.91,-.32,.92,.09,.25,fabric)}
    {[-.32,-.12,.08,.28].map(x=><group key={x}>{block(x,.47,-.197,.19,.72,.008,accent)}{block(x,.73,-.185,.075,.025,.008,metal)}</group>)}
    {block(-.24,.966,-.32,.20,.02,.12,metal)}{block(.23,.964,-.32,.24,.025,.14,'#667176')}
    {block(0,.47,.15,.51,.89,.20,accent)}{block(0,.945,.15,.57,.075,.24,fabric)}
    {[-.15,.15].map(x=><group key={x}>{block(x,.33,.34,.047,.64,.05,metal)}{block(x,.68,.34,.13,.1,.11,wood,true)}</group>)}
  </>;
  if(name==='Bath') return <>
    {block(-.14,.54,-.30,.56,.65,.24,wood)}{block(-.14,.91,-.30,.58,.10,.26,fabric)}
    {block(-.14,1,-.30,.26,.13,.14,'#ffffff',true)}
    {block(-.14,1.76,-.48,.44,.78,.018,'#9cb6be')}
    {block(.29,.13,.17,.30,.18,.42,'#dddcd5')}{block(.43,1.20,.17,.012,2.15,.42,'#a9c5c6')}
    {block(.30,1.77,-.033,.016,.65,.018,metal)}{block(.30,2.1,-.005,.10,.05,.07,metal)}
  </>;
  if(name==='Study'||name==='Flex room') return <>
    {block(0,.82,-.26,.75,.10,.25,wood)}
    {[-.32,.32].map(x=><group key={x}>{block(x,.39,-.26,.045,.78,.22,metal)}</group>)}
    {block(0,1.12,-.3,.23,.36,.022,metal)}{block(0,.49,.02,.22,.13,.18,accent,true)}{block(0,.78,.11,.22,.56,.035,accent,true)}
    {block(0,.24,.02,.09,.45,.09,wood)}
  </>;
  return <>
    {block(0,.04,.08,.79,.045,.59,'#ccbda5')}
    {block(0,.25,-.22,.71,.34,.27,wood,true)}
    {block(0,.66,-.35,.71,.67,.08,accent,true)}
    {[-1,1].map(side=><group key={side}>
      {block(side*.164,.47,-.20,.31,.19,.22,accent,true)}
      {block(side*.345,.52,-.22,.065,.42,.29,accent,true)}
      {block(side*.22,.73,-.29,.14,.27,.065,fabric,true)}
    </group>)}
    {block(0,.2,.12,.20,.35,.12,metal,true)}{block(0,.4,.12,.43,.075,.20,wood,true)}
    {block(.08,.46,.12,.09,.045,.08,fabric)}
  </>;
}
