import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Box, Button, TextField, Typography } from '@mui/material';
import type { ProductStudio } from '../../types/productStudio';
import { ColorPartsTable } from './ColorPartsTable';
import type { modelParts } from './modelPose';
import { PoseEditor } from './PoseEditor';
import './product-studio.css';

export function StudioEditor({
  value,
  onChange,
}: {
  value: ProductStudio;
  onChange: (value: ProductStudio) => void;
}) {
  const { language } = useLanguage();
  const he = language === 'he';
  const [parts, setParts] = useState<ReturnType<typeof modelParts>>([]);
  const [modelUrl, setModelUrl] = useState(value.model);
  const [loadedModel, setLoadedModel] = useState(value.model);
  if (loadedModel !== value.model) {
    setLoadedModel(value.model);
    setModelUrl(value.model);
  }
  const update = (patch: Partial<ProductStudio>) => onChange({ ...value, ...patch });
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
      <details open={!value.model}>
        <summary style={{ cursor: 'pointer', padding: '8px 0' }}>{he ? 'קובץ המודל' : 'Model file'}</summary>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 2 }}>
          {' '}
          <TextField
            label={he ? 'קישור למודל GLB / glTF' : 'GLB / glTF model URL'}
            slotProps={{ htmlInput: { dir: 'ltr' } }}
            value={modelUrl}
            onChange={(e) => setModelUrl(e.target.value)}
            fullWidth
            helperText={
              he
                ? 'יש להשתמש בקישור ישיר שמאפשר טעינה מהאתר.'
                : 'Use a direct link that allows cross-origin loading.'
            }
          />
          <Button
            type="button"
            disabled={modelUrl.trim() === value.model}
            onClick={() =>
              update({
                model: modelUrl.trim(),
                options: value.options.map((option) => ({
                  ...option,
                  nodePaths: [],
                })),
                presets: value.presets.map((p) => ({
                  ...p,
                  movements: [],
                  camera: undefined,
                })),
              })
            }
          >
            {he ? 'טעינת מודל' : 'Load model'}
          </Button>
          <Typography variant="caption" color="text.secondary">
            {he
              ? 'החלפת המודל מאפסת תנוחות ושיוכי צבע. כדי להנפיש דלתות ומכסים, ייצאו אותם כחלקים נפרדים עם צירים במקום החיבור.'
              : 'Changing the model resets poses and color assignments. Export lids and doors as separate parts with their pivots at the hinges.'}
          </Typography>
        </Box>
      </details>
      <Button href="#product-color-parts" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
        {language === 'he' ? 'חלוקת חלקים לצבעים — רשימת חלקים' : 'Divide colors — open parts list'}
      </Button>
      <PoseEditor value={value} onChange={onChange} onPartsChange={setParts} />
      <ColorPartsTable value={value} onChange={onChange} parts={parts} />
    </Box>
  );
}
export function ProductSections({
  value,
  onChange,
}: {
  value: ProductStudio;
  onChange: (value: ProductStudio) => void;
}) {
  const he = useLanguage().language === 'he';
  const update = (patch: Partial<ProductStudio>) => onChange({ ...value, ...patch });
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {value.sections.map((s, i) => (
        <Box key={s.id} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <TextField
            label={he ? 'כותרת' : 'Section title'}
            required
            value={s.title}
            onChange={(e) =>
              update({
                sections: value.sections.map((v, j) => (i === j ? { ...v, title: e.target.value } : v)),
              })
            }
          />
          <TextField
            label={he ? 'תוכן' : 'Content'}
            multiline
            minRows={2}
            value={s.content}
            onChange={(e) =>
              update({
                sections: value.sections.map((v, j) => (i === j ? { ...v, content: e.target.value } : v)),
              })
            }
          />
          <Button
            type="button"
            onClick={() => update({ sections: value.sections.filter((_, j) => i !== j) })}
          >
            {he ? 'הסרת סעיף' : 'Remove section'}
          </Button>
        </Box>
      ))}
      <Button
        type="button"
        onClick={() =>
          update({
            sections: [
              ...value.sections,
              { id: crypto.randomUUID(), title: he ? 'פרטים' : 'Details', content: '' },
            ],
          })
        }
      >
        {he ? '+ הוספת סעיף' : '+ Add details section'}
      </Button>
    </Box>
  );
}
