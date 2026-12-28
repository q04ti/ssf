import { useEffect, useState } from 'react';
import { afterPaint } from '../lib/idle';

/** False on the first render, true once the browser has painted it. Use to defer decorative mounts. */
export function useAfterPaint(idle = false): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => afterPaint(() => setReady(true), idle), [idle]);
  return ready;
}
