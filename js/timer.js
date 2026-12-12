// Phase clock. Reads an absolute end time, ticks 4×/s, calls onEnd once.
export function createTimer({ onTick, onEnd }) {
  let id = 0, endsAt = 0, fired = false;
  function tick() {
    const left = Math.max(0, endsAt - Date.now());
    onTick(Math.ceil(left / 1000));
    if (left <= 0 && !fired) { fired = true; stop(); onEnd(); }
  }
  function stop() { clearInterval(id); id = 0; }
  return {
    run(t) { stop(); endsAt = t; fired = false; tick(); if (!fired) id = setInterval(tick, 250); },
    stop,
    running: () => id !== 0,
    left() { return Math.max(0, endsAt - Date.now()); }
  };
}

export function fmt(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
