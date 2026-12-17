import { SiteShellProvider } from '@/components/site-shell';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShellProvider>{children}</SiteShellProvider>;
}
