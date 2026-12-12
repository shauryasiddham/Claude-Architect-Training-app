import { useEffect, useState } from 'react';
import { bridge, type UpdateState } from './bridge';

/** Live view of the self-updater's state in the main process. */
export function useUpdates(): UpdateState | null {
  const [state, setState] = useState<UpdateState | null>(null);
  useEffect(() => {
    let alive = true;
    bridge.updates.state().then((s) => alive && setState(s));
    const off = bridge.updates.onState(setState);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return state;
}
