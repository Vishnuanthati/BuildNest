'use client';
import {useState} from 'react';
import {Design,ScheduleInput,Site} from '@/lib/engine';

export function BriefControl({design,schedule,onDesign,onSchedule}:{design?:Design;schedule?:ScheduleInput;onDesign?:(d:Design)=>void;onSchedule?:(s:Partial<ScheduleInput>)=>void}){
 const [brief,setBrief]=useState(''),[feedback,setFeedback]=useState('');
 function apply(){
  const words=['zero','one','two','three','four','five','six','seven','eight'];
  const text=brief.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight)\b/g,w=>String(words.indexOf(w)));
  if(design&&onDesign){
   const floors=text.match(/\b([1-5])[- ](?:stor(?:ey|y)s?|floors?)\b/),beds=text.match(/\b([1-8])[- ]?(?:bhk|bedrooms?)\b/);
   if(!floors&&!beds&&!/\bstilt\b/.test(text))return setFeedback('Specify floors, bedrooms, or stilt parking.');
   onDesign({...design,floors:floors?Number(floors[1]):design.floors,bedrooms:beds?Number(beds[1]):design.bedrooms,stilt:/\bstilt\b/.test(text)?!/(no|without)\s+stilt/.test(text):design.stilt});
   setFeedback('Updated the editable design fields.');
  }else if(schedule&&onSchedule){
   const date=text.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0],days=text.match(/\b([56])[- ]days?/);
   if(!date&&(/start|january|february|march|april|may|june|july|august|september|october|november|december/.test(text)||!days))return setFeedback('Enter a full start date such as 2027-07-01. You can also specify 5 or 6 working days.');
   if(date&&(isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))return setFeedback('Enter a valid calendar date.');
   onSchedule({...(date?{start:date}:{}),...(days?{workdays:days[1]==='5'?[1,2,3,4,5]:[1,2,3,4,5,6]}:{})});
   setFeedback('Updated the editable schedule fields.');
  }
 }
 return <details><summary>{design?'Describe your design':'Describe your schedule'}</summary><label>Request<input value={brief} onChange={e=>setBrief(e.target.value)} placeholder={design?'Two-storey villa with stilt parking':'Start 2027-07-01 and work six days a week'}/></label><button className="button secondary" onClick={apply}>Apply to fields</button><p role="status">{feedback}</p></details>
}
type Extracted={width:number;depth:number;unit:'ft'|'m';survey:string;evidence:string};
export function SurveyImport({onApply}:{onApply:(values:Partial<Site>)=>void}){
 const [file,setFile]=useState<File|null>(null),[proposal,setProposal]=useState<Extracted|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function read(){
  if(!file)return;setBusy(true);setProposal(null);
  try{const form=new FormData();form.append('survey',file);const res=await fetch('/api/survey',{method:'POST',body:form});const data=await res.json();if(!res.ok)throw Error(data.error);setProposal(data);setMessage('Review the source excerpt before using the measurements.');}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
 }
 return <details><summary>Extract survey measurements</summary><label>Private survey (PDF, JPEG or PNG, up to 3 MB)<input type="file" disabled={busy} accept=".pdf,.jpg,.jpeg,.png" onChange={e=>{setFile(e.target.files?.[0]??null);setProposal(null)}}/></label><p className="muted">Extraction sends this document to OpenAI. Sign in to use this feature.</p><button disabled={!file||busy} onClick={read} className="button secondary">{busy?'Reading survey…':'Send for extraction'}</button><p role="status">{message}</p>
 {proposal&&<><p>{proposal.width} × {proposal.depth} {proposal.unit} · {proposal.survey}</p><blockquote>{proposal.evidence}</blockquote><button className="button secondary" onClick={()=>{onApply({sample:false,width:proposal.width,depth:proposal.depth,unit:proposal.unit,survey:proposal.survey});setProposal(null);setMessage('Measurements copied. Confirm the site details below.')}}>Use these measurements</button></>}</details>
}
