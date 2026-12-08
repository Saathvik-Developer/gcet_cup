import '@/styles/design-tokens.css';
import './globals.css';
import './branding.css';
import type { Metadata } from 'next';
import {
  Barlow_Condensed,
  Space_Grotesk,
  JetBrains_Mono,
  Tomorrow,
} from 'next/font/google';

const tomorrow = Tomorrow({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  style: ['normal', 'italic'],
  variable: '--font-display',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  style: ['normal', 'italic'],
  variable: '--font-condensed',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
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
      <body>{children}</body>
    </html>
  );
}
