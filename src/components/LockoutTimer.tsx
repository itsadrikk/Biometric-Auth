'use client';
import { useEffect, useState } from 'react';

function format(ms: number) {
  const total = Math.ceil(ms / 1000);
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function LockoutTimer({ endsAt, onExpire }: { endsAt: number; onExpire: () => void }) {
  const [left, setLeft] = useState(Math.max(0, endsAt - Date.now()));

  useEffect(() => {
    const tick = () => {
      const l = Math.max(0, endsAt - Date.now());
      setLeft(l);
      if (l === 0) onExpire();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt, onExpire]);

  return (
    <div className="rounded-card border border-danger/40 bg-red-50 p-4" role="alert">
      <p className="font-medium text-danger">Too many incorrect attempts</p>
      <p className="mt-1 text-sm">Login is blocked for security. You can try again in:</p>
      <p role="timer" className="mt-2 text-3xl font-semibold tabular-nums">
        {format(left)}
      </p>
    </div>
  );
}
