'use client';

import { useEffect } from 'react';

export const usePageTitle = (type: string, name?: string) => {
  useEffect(() => {
    const normalizedName = name?.trim();
    if (!normalizedName) return;

    document.title = `${type} - ${normalizedName} | ISMD`;
  }, [name, type]);
};
