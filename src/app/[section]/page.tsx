import StudioApp from '@/components/studio-app';
import {notFound} from 'next/navigation';
export default async function Page({params}:{params:Promise<{section:string}>}){const {section}=await params;if(!['discover','sales','services','plots','villas','sell','studio','interior','compare','projects','create-project','dashboard','admin','auth'].includes(section))notFound();return <StudioApp initialPage={section}/>}
