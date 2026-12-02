// localStorage resume (wrapped: private mode or blocked storage must not break the game).
const KEY = 'before-the-storm:v1';
export function save(state) { try { if (state) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
