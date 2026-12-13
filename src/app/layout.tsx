import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title:'BuildScope Studio | Telangana', description:'Explore land. Understand its possibilities. Plan your next home.' };
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
