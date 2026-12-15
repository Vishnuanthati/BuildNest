import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BuildVista | Telangana',
  description: 'Explore land. Understand its possibilities. Plan your next home.',
  icons: {
    icon: '/images/buildvista-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
