/**
 * Full-page shell layout: Kainos header, main content area, and footer.
 * Wraps all authenticated page views.
 * @module PageLayout
 */
import type { ReactNode } from 'react';
import KainosHeader from './KainosHeader';

interface PageLayoutProps {
  children: ReactNode;
}

export default function PageLayout({ children }: PageLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F5]">
      <KainosHeader />
      <main id="main-content" className="flex-1 max-w-screen-xl mx-auto w-full px-4 sm:px-6 py-6">
        {children}
      </main>
      <footer className="bg-[#1A1A2E] text-white py-4 mt-8">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-xs text-white/60">
            © {new Date().getFullYear()} Kainos Group plc
          </p>
          <p className="text-xs text-white/60">
            Delivery Excellence Framework · Prototype v0.1
          </p>
        </div>
      </footer>
    </div>
  );
}
