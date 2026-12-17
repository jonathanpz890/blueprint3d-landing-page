import type { ChangeEvent, FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export interface ContactDetails {
  name: string;
  email: string;
  phone: string;
  comments: string;
}

interface Props {
  form: ContactDetails;
  onChange: (field: keyof ContactDetails, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  canSubmitOrder: boolean;
  inventoryPending: boolean;
  hasSliceErrors: boolean;
  submitting: boolean;
}

export function OrderContactForm({ form, onChange, onSubmit, canSubmitOrder, inventoryPending, hasSliceErrors, submitting }: Props) {
  const { language, t } = useLanguage();
  const handleFieldChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    if (name === 'name' || name === 'email' || name === 'phone' || name === 'comments') {
      onChange(name, value);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="form-group mb-0">
        <label htmlFor="quote-name" className="form-label">{t('quoteFormName')}</label>
        <input
          type="text"
          autoComplete="name"
          id="quote-name" name="name" maxLength={120}
          required
          placeholder={language === 'he' ? 'ישראל ישראלי' : 'Jane Doe'}
          className="form-input"
          value={form.name}
          onChange={handleFieldChange}
        />
      </div>

      <div className="form-group mb-0">
        <label htmlFor="quote-email" className="form-label">{t('quoteFormEmail')}</label>
        <input
          type="email"
          autoComplete="email"
          dir="ltr"
          id="quote-email" name="email" maxLength={254}
          required
          placeholder="you@example.com"
          className="form-input"
          value={form.email}
          onChange={handleFieldChange}
        />
      </div>

      <div className="form-group mb-0">
        <label htmlFor="quote-phone" className="form-label">{language === 'he' ? 'טלפון' : 'Phone Number'}</label>
        <input
          type="tel"
          autoComplete="tel"
          dir="ltr"
          id="quote-phone" name="phone" maxLength={50}
          placeholder={language === 'he' ? '050-000-0000' : '+1 (555) 000-0000'}
          className="form-input"
          value={form.phone}
          onChange={handleFieldChange}
        />
      </div>

      <div className="form-group mb-2">
        <label htmlFor="quote-comments" className="form-label">{t('quoteFormComments')}</label>
        <textarea
          id="quote-comments" name="comments" maxLength={4000}
          rows={3}
          placeholder={t('quoteFormCommentsPlh')}
          className="form-textarea resize-none"
          value={form.comments}
          onChange={handleFieldChange}
        />
      </div>

      {!canSubmitOrder && (
        <p id="slice-order-status" role="status" className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {hasSliceErrors
            ? (language === 'he' ? 'נדרש חישוב תקין לכל הקבצים לפני שליחת ההזמנה.' : 'Every model needs a successful slice before the order can be submitted.')
            : (language === 'he' ? 'מחשבים את הקבצים. אפשר לשלוח את ההזמנה כשהחישוב יסתיים.' : 'Models are being sliced. You can submit once every calculation is complete.')}
        </p>
      )}
      <button type="submit" className="btn-primary w-full justify-center" disabled={!canSubmitOrder || inventoryPending || submitting} aria-describedby={!canSubmitOrder ? 'slice-order-status' : undefined}>
        {t('quoteFormSubmit')}
      </button>
    </form>
  );
}
