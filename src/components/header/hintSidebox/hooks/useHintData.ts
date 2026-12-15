import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { FileNode, SearchMatchType } from '@/lib/appTypes';
import { fetchApi } from '@/lib/basePath';

export function useHintTree() {
  const [tree, setTree] = useState<FileNode[]>([]);

  useEffect(() => {
    const cached = localStorage.getItem('cached-hint-tree');
    if (cached) setTree(JSON.parse(cached));

    fetchApi('/api/hint-tree')
      .then((r) => {
        if (!r.ok) throw new Error('Unable to load hint tree');
        return r.json();
      })
      .then((data: FileNode[]) => {
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Hint tree is empty');
        }
        setTree(data);
        localStorage.setItem('cached-hint-tree', JSON.stringify(data));
      })
      .catch(() => {
        if (cached) setTree(JSON.parse(cached));
      });
  }, []);

  return tree;
}

export function useHintSearch(query: string) {
  const [matches, setMatches] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!query) {
      setMatches(new Set());
      return;
    }

    const id = setTimeout(async () => {
      try {
        const res = await fetchApi(
          `/api/hint-search?q=${encodeURIComponent(query)}`,
        );
        const data: { matches: SearchMatchType[] } = await res.json();
        setMatches(new Set(data.matches.map((m) => m.path)));
      } catch {
        setMatches(new Set());
      }
    }, 300);

    return () => clearTimeout(id);
  }, [query]);

  return matches;
}

export function useHintFile(path: string) {
  const cacheKey = `cached-hint-file-${path}`;

  return useQuery({
    queryKey: ['hint-file', path],
    staleTime: 0,
    retry: false,
    networkMode: 'always',
    initialData: () => localStorage.getItem(cacheKey) ?? undefined,
    queryFn: async ({ signal }) => {
      const response = await fetchApi(
        `/api/hint-file?filePath=${encodeURIComponent(path)}`,
        { signal },
      );
      if (!response.ok) throw new Error('Unable to load hint file');

      const { content }: { content: unknown } = await response.json();
      if (typeof content !== 'string') {
        throw new Error('Hint file response has no content');
      }

      try {
        localStorage.setItem(cacheKey, content);
      } catch {
        // The article is still available when the offline cache is full.
      }
      return content;
    },
  });
}
