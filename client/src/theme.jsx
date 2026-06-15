import { createContext, useCallback, useContext, useState } from 'react';

const Ctx = createContext(null);
export const useUi = () => useContext(Ctx);

export function UiProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'light');
  const [toasts, setToasts] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [meetingModal, setMeetingModal] = useState(null);

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('ms-theme', next); } catch {}
      return next;
    });
  }, []);

  const toast = useCallback((kind, title, msg) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, title, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const askConfirm = useCallback((opts) => new Promise((res) => setConfirm({ ...opts, res })), []);
  const resolveConfirm = (v) => { if (confirm) confirm.res(v); setConfirm(null); };

  const openMeeting = useCallback((opts = {}) => setMeetingModal(opts), []);
  const closeMeeting = useCallback(() => setMeetingModal(null), []);

  return (
    <Ctx.Provider value={{ theme, toggleTheme, toasts, toast, confirm, askConfirm, resolveConfirm, meetingModal, openMeeting, closeMeeting }}>
      {children}
    </Ctx.Provider>
  );
}
