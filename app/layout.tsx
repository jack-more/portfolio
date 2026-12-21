import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Geist_Mono } from 'next/font/google';
import './globals.css';
import GameEffects from './components/GameEffects';

// Morello Grotesk: Jack's custom face, built on Onest (SIL OFL 1.1, see app/fonts/OFL.txt)
const morello = localFont({
  src: [
    { path: './fonts/MorelloGrotesk-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/MorelloGrotesk-ExtraBold.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-sans',
  display: 'swap',
});
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Jack Morello',
  description: 'Jack Morello runs Ballast Research: research, development and media distribution, Los Angeles.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${morello.variable} ${mono.variable}`}>
      <body>
        {children}
        <GameEffects />
      </body>
    </html>
  );
}
