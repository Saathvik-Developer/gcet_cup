import '@/styles/design-tokens.css';
import './globals.css';
import './branding.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import GlobalPageLoader from '@/components/GlobalPageLoader';

const tomorrow = localFont({
  src: [
    { path: './fonts/tomorrow-700.woff2', weight: '700', style: 'normal' },
    { path: './fonts/tomorrow-800.woff2', weight: '800', style: 'normal' },
    { path: './fonts/tomorrow-900.woff2', weight: '900', style: 'normal' },
    { path: './fonts/tomorrow-700-italic.woff2', weight: '700', style: 'italic' },
    { path: './fonts/tomorrow-800-italic.woff2', weight: '800', style: 'italic' },
    { path: './fonts/tomorrow-900-italic.woff2', weight: '900', style: 'italic' },
  ],
  variable: '--font-display',
  display: 'swap',
});

const barlowCondensed = localFont({
  src: [
    { path: './fonts/barlow-600.woff2', weight: '600', style: 'normal' },
    { path: './fonts/barlow-700.woff2', weight: '700', style: 'normal' },
    { path: './fonts/barlow-800.woff2', weight: '800', style: 'normal' },
    { path: './fonts/barlow-900.woff2', weight: '900', style: 'normal' },
    { path: './fonts/barlow-600-italic.woff2', weight: '600', style: 'italic' },
    { path: './fonts/barlow-700-italic.woff2', weight: '700', style: 'italic' },
    { path: './fonts/barlow-800-italic.woff2', weight: '800', style: 'italic' },
    { path: './fonts/barlow-900-italic.woff2', weight: '900', style: 'italic' },
  ],
  variable: '--font-condensed',
  display: 'swap',
});

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk.woff2',
  weight: '400 700',
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: [
    { path: './fonts/jetbrains-mono-500.woff2', weight: '500', style: 'normal' },
    { path: './fonts/jetbrains-mono-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GCET CUP 2027 | United in Sports',
  description:
    'Official GCET CUP 2027 Cricket and Football registration portal — Geethanjali College of Engineering and Technology',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${tomorrow.variable} ${barlowCondensed.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <GlobalPageLoader />
        {children}
      </body>
    </html>
  );
}
