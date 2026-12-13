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
      <div className="mt-4 rounded-lg border border-white/[0.08] bg-[#080c14] px-4 py-3 text-xs text-slate-300">
        Checking browser WebGPU support...
      </div>
    );
  }

  if (status === 'supported') {
    return (
      <div className="mt-4 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
        WebGPU detected: Your browser is ready for high-FPS 3D web rendering.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-lg border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
      WebGPU not detected. Try Chrome or Edge with hardware acceleration enabled if the game stutters or fails to load.
    </div>
  );
}
