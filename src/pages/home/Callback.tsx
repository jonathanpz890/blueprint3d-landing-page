import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { PhoneCall, Send, CheckCircle2, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { API_BASE } from '../../utils/api';
import { requestCallback } from './requestCallback';

export function Callback({ children }: { children: ReactNode }) {
  const he = useLanguage().language === 'he';
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [id, setId] = useState('');
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) toggle.current?.focus();
    else
      requestAnimationFrame(() => {
        const el = panel.current;
        el?.querySelector('input')?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: 'nearest' });
      });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || id) return;
    const data = new FormData(e.currentTarget);
    setPending(true);
    setError(false);
    try {
      setId(await requestCallback(API_BASE, data, he));
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="bp-contact"
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') changeOpen(false);
      }}
    >
      <div className="bp-contact-actions">
        {children}
        <button
          type="button"
          ref={toggle}
          aria-expanded={open}
          aria-controls="bp-callback"
          className="bp-action bp-call-toggle"
          onClick={() => changeOpen(!open)}
        >
          {open ? <X size={19} /> : <PhoneCall size={19} />}
          {open ? (he ? 'סגירה' : 'Close') : he ? 'חזרו אליי' : 'Request a call'}
        </button>
      </div>
      <div ref={panel} hidden={!open} className="bp-call-panel" id="bp-callback">
        {id ? (
          <p role="status">
            <CheckCircle2 size={24} />
            {he
              ? 'קיבלנו את הפרטים ונחזור אליכם בטלפון. מספר פנייה'
              : 'We received your details and will call you back. Reference'}{' '}
            <bdi>{id}</bdi>
          </p>
        ) : (
          <form
            onSubmit={submit}
            aria-label={he ? 'בקשה לשיחה חוזרת' : 'Request a callback'}
            aria-busy={pending}
          >
            <h3>{he ? 'השאירו פרטים ונחזור אליכם' : 'Leave your details and we’ll call you back'}</h3>
            <div className="bp-call-fields">
              <label>
                {he ? 'שם מלא' : 'Full name'}
                <input name="name" autoComplete="name" required pattern=".*\S.*" maxLength={100} dir="auto" />
              </label>
              <label>
                {he ? 'טלפון לחזרה' : 'Phone number'}
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  pattern="\+?(?:[0-9\(\)\. \-]*[0-9]){7,15}"
                  maxLength={25}
                  dir="ltr"
                />
              </label>
              <label>
                {he ? 'דוא״ל' : 'Email'}
                <input type="email" name="email" autoComplete="email" maxLength={254} required dir="ltr" />
              </label>
            </div>
            <label>
              {he ? 'במה נוכל לעזור? (לא חובה)' : 'How can we help? (optional)'}
              <textarea name="message" rows={2} maxLength={1500} dir="auto" />
            </label>
            <div className="bp-call-bottom">
              <button type="submit" className="bp-action" disabled={pending}>
                <Send size={18} />
                {pending ? (he ? 'שולחים…' : 'Sending…') : he ? 'שליחת פרטים' : 'Send request'}
              </button>
              <a href="/privacy" target="_blank" rel="noopener noreferrer">
                {he ? 'מדיניות פרטיות' : 'Privacy policy'}
              </a>
            </div>
            {error && (
              <p role="alert">
                {he
                  ? 'לא התקבל אישור לשליחה. אפשר לנסות שוב או להתקשר אלינו.'
                  : 'We couldn’t confirm your request. Please try again or call us.'}{' '}
                <a dir="ltr" href="tel:+972508755548">
                  050-8755548
                </a>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
