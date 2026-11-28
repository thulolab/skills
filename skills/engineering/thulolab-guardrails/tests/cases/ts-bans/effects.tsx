import { useEffect, useState } from 'react';

export function List({ items }: { items: string[] }) {
  const [filtered, setFiltered] = useState<string[]>([]);
  useEffect(() => {
    setFiltered(items.filter(Boolean));
  }, [items]);
  return <p>{filtered.length}</p>;
}
