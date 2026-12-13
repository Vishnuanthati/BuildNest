import {NextRequest,NextResponse} from 'next/server';
import {serverDb} from '@/lib/supabase-server';
export async function GET(req:NextRequest){
 const code=req.nextUrl.searchParams.get('code');
 if(code){
  const db=await serverDb();
  const {error}=await db.auth.exchangeCodeForSession(code);
  if(!error){
   const next=req.nextUrl.searchParams.get('next');
   if(next){
    const destination=new URL(next,req.url);
    if(destination.origin===req.nextUrl.origin)return NextResponse.redirect(destination);
   }
   return NextResponse.redirect(new URL('/auth?verified=1',req.url));
  }
 }
 return NextResponse.redirect(new URL('/auth?error=verification',req.url));
}
