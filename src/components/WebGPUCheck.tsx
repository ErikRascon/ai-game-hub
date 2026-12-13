import { useEffect, useState } from 'react';

type Status = 'checking' | 'supported' | 'unsupported';

export default function WebGPUCheck() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    if (!('gpu' in navigator)) {
      setStatus('unsupported');
      return;
    }
    (navigator as Navigator & { gpu: { requestAdapter: () => Promise<unknown> } }).gpu
      .requestAdapter()
      .then((adapter) => {
        setStatus(adapter ? 'supported' : 'unsupported');
      })
      .catch(() => setStatus('unsupported'));
  }, []);

  if (status === 'checking') {
    return (
      <div class="mt-4 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-3 text-xs text-slate-300">
        Checking browser WebGPU support...
      </div>
    );
  }

  if (status === 'supported') {
    return (
      <div class="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
        WebGPU detected: Your browser is ready for high-FPS 3D web rendering.
      </div>
    );
  }

  return (
    <div class="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
      WebGPU not detected. Try Chrome or Edge with hardware acceleration enabled if the game stutters or fails to load.
    </div>
  );
}
