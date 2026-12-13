import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {siteSchema,designSchema,calculate,geometry,explain,RULE_URL} from '@/lib/engine';
const input=z.object({question:z.string().min(1).max(1000),site:siteSchema,design:designSchema});
export async function POST(req:NextRequest){try{const {question,site,design}=input.parse(await req.json());const result=calculate(site,undefined,geometry(calculate(site),design).height);const answer=explain(result,design,question);return NextResponse.json({answer,citations:result.missing.length?[]:[{title:'G.O.168 · Rule 5, Table III',url:RULE_URL}],mode:'Deterministic cited explanation',version:result.version})}catch{return NextResponse.json({error:'Check site inputs and try again.'},{status:400})}}
