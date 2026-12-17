import { useRef, useState, type FormEvent } from 'react';
import { Add, DeleteOutlined, EditOutlined, Newspaper, Public, VisibilityOff } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { Article } from '../types';
import { useLanguage } from '../../../context/LanguageContext';

type ArticleDraft = Omit<Article, 'id' | 'createdAt' | 'updatedAt' | 'publishedAt'>;
const emptyDraft: ArticleDraft = {
  slug: '',
  titleEn: '',
  titleHe: '',
  excerptEn: '',
  excerptHe: '',
  bodyEn: '',
  bodyHe: '',
  coverImageUrl: '',
  status: 'draft',
  isSample: false,
};

interface ArticlesTabProps {
  articles: Article[];
  onSave: (article: Partial<Article>, isNew: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onUploadCover: (file: File) => Promise<string>;
}

export function ArticlesTab({ articles, onSave, onDelete, onUploadCover }: ArticlesTabProps) {
  const { language } = useLanguage();
  const he = language === 'he';
  const fileInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [draft, setDraft] = useState<ArticleDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);

  const beginCreate = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setFormError('');
    setOpen(true);
  };
  const beginEdit = (article: Article) => {
    setEditing(article);
    setDraft({
      slug: article.slug,
      titleEn: article.titleEn,
      titleHe: article.titleHe,
      excerptEn: article.excerptEn,
      excerptHe: article.excerptHe,
      bodyEn: article.bodyEn,
      bodyHe: article.bodyHe,
      coverImageUrl: article.coverImageUrl,
      status: article.status,
      isSample: article.isSample,
    });
    setFormError('');
    setOpen(true);
  };
  const setField = (field: keyof ArticleDraft, value: string) =>
    setDraft((old) => ({ ...old, [field]: value }));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await onSave({ ...draft, ...(editing ? { id: editing.id } : {}) }, !editing);
      setOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save article');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 3 }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {he ? 'מאמרים' : 'Articles'}
          </Typography>
          <Typography color="text.secondary">
            {he ? 'ניהול מאמרים בעברית ובאנגלית באתר.' : 'Manage public blog posts in English and Hebrew.'}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={beginCreate}>
          {he ? 'מאמר חדש' : 'New article'}
        </Button>
      </Stack>
      {articles.length === 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ py: 7, textAlign: 'center' }}>
            <Newspaper color="disabled" sx={{ fontSize: 42 }} />
            <Typography variant="h6" sx={{ mt: 1 }}>
              {he ? 'אין מאמרים עדיין' : 'No articles yet'}
            </Typography>
            <Typography color="text.secondary">
              {he ? 'צרו מאמר כדי לפרסם אותו בבלוג.' : 'Create a post to publish it on the blog.'}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1.5}>
          {articles.map((article) => (
            <Card key={article.id} variant="outlined">
              <CardContent sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                {article.coverImageUrl ? (
                  <Box
                    component="img"
                    src={article.coverImageUrl}
                    alt=""
                    sx={{ width: 76, height: 60, objectFit: 'cover', borderRadius: 1 }}
                  />
                ) : (
                  <Box
                    sx={{
                      width: 76,
                      height: 60,
                      display: 'grid',
                      placeItems: 'center',
                      bgcolor: 'action.hover',
                      borderRadius: 1,
                    }}
                  >
                    <Newspaper color="disabled" />
                  </Box>
                )}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                    <Typography variant="h6" noWrap>
                      {he ? article.titleHe : article.titleEn}
                    </Typography>
                    <Chip
                      size="small"
                      icon={article.status === 'published' ? <Public /> : <VisibilityOff />}
                      label={he ? (article.status === 'published' ? 'פורסם' : 'טיוטה') : article.status}
                      color={article.status === 'published' ? 'success' : 'default'}
                    />
                    {article.isSample && (
                      <Chip size="small" label={he ? 'לדוגמה' : 'Sample'} variant="outlined" />
                    )}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {he ? article.titleEn : article.titleHe} · /blog/{article.slug}
                  </Typography>
                </Box>
                <IconButton
                  aria-label={he ? 'עריכת מאמר' : 'Edit article'}
                  onClick={() => beginEdit(article)}
                >
                  <EditOutlined />
                </IconButton>
                <IconButton
                  aria-label={he ? 'מחיקת מאמר' : 'Delete article'}
                  color="error"
                  onClick={() => void onDelete(article.id)}
                >
                  <DeleteOutlined />
                </IconButton>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
      <Dialog open={open} onClose={() => !saving && setOpen(false)} fullWidth maxWidth="md">
        <Box component="form" onSubmit={save}>
          <DialogTitle>
            {editing ? (he ? 'עריכת מאמר' : 'Edit article') : he ? 'מאמר חדש' : 'New article'}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {formError && <Alert severity="error">{formError}</Alert>}
              <TextField
                required
                label={he ? 'כתובת (slug)' : 'URL slug'}
                value={draft.slug}
                onChange={(e) => setField('slug', e.target.value.toLowerCase().trim().replace(/\s+/g, '-'))}
                helperText={
                  he ? 'אותיות באנגלית, מספרים ומקפים בלבד' : 'Lowercase letters, numbers, and hyphens'
                }
              />
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <TextField
                  required
                  fullWidth
                  label="Title (English)"
                  value={draft.titleEn}
                  onChange={(e) => setField('titleEn', e.target.value)}
                />
                <TextField
                  required
                  fullWidth
                  label="כותרת (עברית)"
                  value={draft.titleHe}
                  onChange={(e) => setField('titleHe', e.target.value)}
                />
              </Stack>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <TextField
                  required
                  fullWidth
                  multiline
                  minRows={2}
                  label="Excerpt (English)"
                  value={draft.excerptEn}
                  onChange={(e) => setField('excerptEn', e.target.value)}
                />
                <TextField
                  required
                  fullWidth
                  multiline
                  minRows={2}
                  label="תקציר (עברית)"
                  value={draft.excerptHe}
                  onChange={(e) => setField('excerptHe', e.target.value)}
                />
              </Stack>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <TextField
                  required
                  fullWidth
                  multiline
                  minRows={7}
                  label="Article body (English)"
                  value={draft.bodyEn}
                  onChange={(e) => setField('bodyEn', e.target.value)}
                />
                <TextField
                  required
                  fullWidth
                  multiline
                  minRows={7}
                  label="תוכן המאמר (עברית)"
                  value={draft.bodyHe}
                  onChange={(e) => setField('bodyHe', e.target.value)}
                />
              </Stack>
              <Stack direction="row" spacing={1}>
                <TextField
                  fullWidth
                  label={he ? 'קישור לתמונת שער' : 'Cover image URL (optional)'}
                  value={draft.coverImageUrl}
                  onChange={(e) => setField('coverImageUrl', e.target.value)}
                />
                <Button variant="outlined" component="label" disabled={uploading}>
                  {uploading ? (he ? 'מעלה…' : 'Uploading…') : he ? 'העלאת תמונה' : 'Upload image'}
                  <input
                    hidden
                    ref={fileInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      setUploading(true);
                      setFormError('');
                      try {
                        setField('coverImageUrl', await onUploadCover(file));
                      } catch (cause) {
                        setFormError(cause instanceof Error ? cause.message : 'Image upload failed');
                      } finally {
                        setUploading(false);
                        event.target.value = '';
                      }
                    }}
                  />
                </Button>
              </Stack>
              <TextField
                select
                label={he ? 'מצב פרסום' : 'Publication status'}
                value={draft.status}
                onChange={(e) => setField('status', e.target.value)}
              >
                <MenuItem value="draft">{he ? 'טיוטה' : 'Draft'}</MenuItem>
                <MenuItem value="published">{he ? 'פורסם' : 'Published'}</MenuItem>
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setOpen(false)} disabled={saving}>
              {he ? 'ביטול' : 'Cancel'}
            </Button>
            <Button type="submit" variant="contained" disabled={saving || uploading}>
              {saving ? (he ? 'שומר…' : 'Saving…') : he ? 'שמירת מאמר' : 'Save article'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
