import { useState } from 'react';

export function Panel() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [count, setCount] = useState(0);
  return <button onClick={() => { setOpen(!open); setBusy(!busy); setCount(count + 1); }}>{count}</button>;
}
