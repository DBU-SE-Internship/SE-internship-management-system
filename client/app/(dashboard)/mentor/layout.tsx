import React from 'react';
import { Open_Sans } from 'next/font/google';

const openSans = Open_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export default function MentorModuleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className={openSans.className}>{children}</div>;
}

