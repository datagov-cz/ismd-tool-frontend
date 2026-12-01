import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Nový slovník | ISMD' };

export default function CreateDictionaryLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
