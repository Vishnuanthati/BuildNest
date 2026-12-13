'use client';
import {useState} from 'react';
import {browserDb} from '@/lib/supabase-browser';
export default function CatalogEntry({refresh}:{refresh:()=>void}){
 const [message,setMessage]=useState('');
 return <details className="management-card"><summary>Create inventory listing</summary><form onSubmit={async e=>{
 e.preventDefault();const form=e.currentTarget,d=new FormData(form);
 const details:Record<string,unknown>={purpose:d.get('purpose'),description:d.get('description'),amenities:String(d.get('amenities')).split(',').map(s=>s.trim()).filter(Boolean),builder:d.get('builder'),essentials:d.get('essentials')};
 for(const key of ['bedrooms','parking','taxes','maintenance','commute'])if(d.get(key))details[key]=Number(d.get(key));
 for(const key of ['image','floorPlan','video','tour'])if(d.get(key))details[key]=String(d.get(key));
 const {error}=await browserDb().from('properties').insert({name:d.get('name'),kind:d.get('kind'),price:Number(d.get('price')),area:Number(d.get('area')),district:d.get('district'),locality:d.get('locality'),publication:'submitted',details});
 setMessage(error?.message??'Listing submitted for publication review.');if(!error){form.reset();refresh()}
 }}><div className="form-grid">{[['name','Listing name'],['district','Telangana district'],['locality','Locality']].map(([key,label])=><label key={key}>{label}<input required name={key}/></label>)}<label>Transaction<select name="purpose"><option>Buy</option><option>Rent</option></select></label><label>Category<select name="kind"><option>apartment</option><option>office</option><option>shop</option></select></label>
 {[['price','Base price or monthly rent'],['area','Area in sq ft'],['bedrooms','Bedrooms'],['parking','Parking charge'],['taxes','Disclosed taxes'],['maintenance','Monthly maintenance'],['commute','Estimated commute (minutes)']].map(([key,label])=><label key={key}>{label}<input name={key} type="number" step="any" min={key==='area'?1:0} required={key==='area'||key==='price'}/></label>)}
 {[['description','Description'],['builder','Builder'],['amenities','Amenities (comma-separated)'],['essentials','Neighbourhood and commute destination']].map(([key,label])=><label key={key}>{label}<input name={key}/></label>)}
 {[['image','Photo URL'],['floorPlan','Floor plan URL'],['video','Walkthrough video URL'],['tour','360° tour URL']].map(([key,label])=><label key={key}>{label}<input name={key} type="url" pattern="https://.*"/></label>)}</div><button className="button secondary">Submit listing</button><p role="status">{message}</p></form></details>
}
