import { useEffect, useState } from 'react';

// A button that needs two clicks: the first arms it (and shows `ask`), the second does it.
// It disarms itself after a few seconds. Used for anything that deletes.
export default function Sure({ children, ask = 'Sure?', onYes, className = '', ...rest }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  const click = (e) => {
    e.stopPropagation();
    if (!armed) return setArmed(true);
    setArmed(false);
    return onYes();
  };
  return <button {...rest} className={`${className} ${armed ? 'danger' : ''}`} onClick={click}>{armed ? ask : children}</button>;
}
