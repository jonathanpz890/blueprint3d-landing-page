import { useRef, useState } from 'react';
import { Alert, Button } from '@mui/material';
import { ImagePlus, X, Star } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { adminFetch, ADMIN_SESSION_KEY } from '../../../utils/adminFetch';
import { API_BASE } from '../../../utils/api';

import { isPhotoUrl, photoPatch } from '../catalogDraft';
type Photos = { imageUrl?: string; imageUrls?: string[] };
export function PhotoPicker({
  item,
  update,
  busy,
  setBusy,
  disabled = false,
}: {
  item: Photos;
  update: (patch: Required<Photos>) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  disabled?: boolean;
}) {
  const he = useLanguage().language === 'he';
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const [drag, setDrag] = useState(false);
  const images = item.imageUrls?.length ? item.imageUrls : item.imageUrl ? [item.imageUrl] : [];
  const locked = disabled || busy;
  function commit(list: string[]) {
    update(photoPatch(list));
    setError('');
  }
  async function upload(files: File[]) {
    if (!files.length || locked) return;
    if (files.length + images.length > 10) {
      setError(he ? 'ניתן להוסיף עד 10 תמונות בסך הכול.' : 'Choose up to 10 images in total.');
      return;
    }
    const types: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
    };
    if (
      files.some((f) => {
        const type = types[f.name.split('.').pop()!.toLowerCase()];
        return !type || (!!f.type && type !== f.type);
      })
    ) {
      setError(he ? 'בחרו קובצי PNG, JPG, WebP או GIF.' : 'Choose PNG, JPG, WebP or GIF files.');
      return;
    }
    const token = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!token) {
      setError(he ? 'התחברו מחדש כדי להעלות קבצים.' : 'Sign in again to upload.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const results = await Promise.allSettled(
        files.map(async (file) => {
          const data = new FormData();
          data.append('file', file);
          const response = await adminFetch(API_BASE + '/upload/image', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + token },
            body: data,
          });
          const result = await response.json();
          if (!response.ok || typeof result.url !== 'string' || !result.url.trim()) throw Error(file.name);
          return result.url as string;
        }),
      );
      const saved = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      if (saved.length) commit([...images, ...saved]);
      const failed = files.filter((_, i) => results[i].status === 'rejected');
      if (failed.length)
        setError((he ? 'ההעלאה נכשלה עבור ' : 'Could not upload ') + failed.map((f) => f.name).join(', '));
    } finally {
      setBusy(false);
    }
  }
  function addUrl() {
    const value = url.trim();
    if (!isPhotoUrl(value)) {
      setError(he ? 'כתובת תמונה לא תקינה' : 'Enter a valid image URL');
      return;
    }
    commit([...images, value]);
    setUrl('');
  }
  return (
    <div className="desk-photos">
      <strong>
        {he ? 'תמונות' : 'Photos'} · {images.length}/10
      </strong>
      <div className="desk-thumbs">
        {images.map((src, i) => (
          <div key={src + i}>
            <img src={src} alt={String(i + 1)} />
            <button
              disabled={locked}
              type="button"
              aria-label={(he ? 'הסרה ' : 'Remove ') + (i + 1)}
              onClick={() => commit(images.filter((_, j) => j !== i))}
            >
              <X size={15} />
            </button>
            <button
              disabled={locked || i === 0}
              type="button"
              onClick={() => commit([src, ...images.filter((_, j) => j !== i)])}
            >
              <Star size={13} fill={i === 0 ? 'currentColor' : 'none'} />
              {i === 0 ? (he ? 'שער' : 'Cover') : he ? 'בחירה כשער' : 'Set cover'}
            </button>
          </div>
        ))}
      </div>
      {images.length < 10 && (
        <>
          <input
            type="file"
            hidden
            multiple
            ref={input}
            accept="image/jpeg,image/webp,image/png,image/gif"
            onChange={(e) => {
              void upload(Array.from(e.target.files || []));
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className={'desk-drop' + (drag ? ' dragging' : '')}
            disabled={locked}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              void upload(Array.from(e.dataTransfer.files));
            }}
          >
            <ImagePlus size={23} />
            {busy
              ? he
                ? 'מעלה תמונות…'
                : 'Uploading…'
              : he
                ? 'גררו לכאן תמונות או לחצו לבחירה'
                : 'Drop photos here or choose files'}
            <small>JPG · PNG · WebP · GIF</small>
          </button>
          <details>
            <summary>{he ? 'הוספה מקישור' : 'Add from URL'}</summary>
            <div>
              <input
                type="text"
                dir="ltr"
                aria-label={he ? 'קישור לתמונה' : 'Image URL'}
                placeholder="https://"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!locked) addUrl();
                  }
                }}
              />
              <Button type="button" disabled={locked || !url.trim()} onClick={addUrl}>
                {he ? 'הוספה' : 'Add'}
              </Button>
            </div>
          </details>
        </>
      )}
      {error && <Alert severity="error">{error}</Alert>}
    </div>
  );
}
