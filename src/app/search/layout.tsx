import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Vyhledávání | ISMD' };

export default function SearchLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
