import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RealHouz | Telangana',
  description: 'From finding land to building dreams. Explore plots, architectural plans, and construction estimates.',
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
