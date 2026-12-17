import { PhotoPicker } from '../components/PhotoPicker';
import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  Grid,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  TextField,
  MenuItem,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Divider,
} from '@mui/material';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import type { GalleryItem, Order } from '../types';

interface GalleryTabProps {
  gallery: GalleryItem[];
  orders: Order[];
  onSave: (item: Partial<GalleryItem>, isNew: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const formatTime = (secs: number) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

function blankProject(): Partial<GalleryItem> {
  return {
    titleEn: '',
    titleHe: '',
    descEn: '',
    descHe: '',
    material: 'PLA',
    layerHeight: '0.20 mm',
    infill: '20%',
    weight: '15 g',
    time: '1h 30m',
    imageUrl: '',
    imageUrls: [],
    category: 'fdm',
  };
}

export const GalleryTab: React.FC<GalleryTabProps> = ({ gallery, orders, onSave, onDelete }) => {
  const { language } = useLanguage();
  const he = language === 'he';
  const [isModalOpen, setIsModalOpen] = useState(
    () => new URLSearchParams(location.search).get('new') === '1',
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [query, setQuery] = useState('');
  const visible = gallery.filter((item) =>
    [item.titleHe, item.titleEn, item.material, item.category]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function close() {
    if (saving || uploading) return;
    setIsModalOpen(false);
    setSaveError('');
    if (location.search === '?new=1') window.history.replaceState(null, '', location.pathname);
  }
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [formData, setFormData] = useState<Partial<GalleryItem>>(blankProject);
  const [notice, setNotice] = useState('');

  const [uploading, setUploading] = useState(false);
  const getImageUrls = (item: GalleryItem) =>
    item.imageUrls?.length ? item.imageUrls : item.imageUrl ? [item.imageUrl] : [];
  const handleOpenNew = () => {
    setEditingItem(null);
    setFormData(blankProject());
    setIsModalOpen(true);
  };

  const handleEdit = (item: GalleryItem) => {
    setEditingItem(item);
    setFormData(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;
    if (!formData.titleEn?.trim() || !formData.titleHe?.trim()) {
      setSaveError(he ? 'יש למלא כותרת בשתי השפות' : 'Enter both titles');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await onSave(formData, !editingItem);
      close();
      setQuery('');
      setNotice(
        editingItem
          ? he
            ? 'השינויים נשמרו'
            : 'Changes saved'
          : he
            ? 'הפרויקט נוסף לגלריה'
            : 'Project added to gallery',
      );
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : he ? 'השמירה נכשלה' : 'Unable to save project');
    } finally {
      setSaving(false);
    }
  };

  // Import completed / shipped orders models
  const completedModels = orders
    .filter((o) => o.status === 'completed' || o.status === 'shipped')
    .flatMap((o) =>
      o.models.map((m) => ({
        orderId: o.id,
        customerName: o.customer.name,
        modelName: m.name,
        material: m.material,
        layerHeight: `${m.layerHeight} mm`,
        infill: `${m.infill}%`,
        weight: `${m.weightg ? m.weightg.toFixed(1) : 0} g`,
        time: m.timeSeconds ? formatTime(m.timeSeconds) : '0m',
        fileKey: m.fileKey,
      })),
    );

  const handleImportModel = (item: (typeof completedModels)[0]) => {
    setEditingItem(null);
    setFormData({
      titleEn: item.modelName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '), // strip extension and replace separators
      titleHe: item.modelName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      descEn: `Custom 3D print in ${item.material}.`,
      descHe: `הדפסת תלת־ממד מחומר ${item.material}.`,
      material: item.material,
      layerHeight: item.layerHeight,
      infill: item.infill,
      weight: item.weight,
      time: item.time,
      imageUrl: '',
      imageUrls: [],
      category: item.material === 'TPU' ? 'flexible' : 'fdm',
    });
    setIsImportModalOpen(false);
    setIsModalOpen(true);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
            {language === 'he' ? 'גלריית עבודות' : 'Gallery'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {language === 'he'
              ? 'בחרו אילו פרויקטים יוצגו בגלריה באתר.'
              : 'Choose which projects appear in the gallery.'}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<Plus size={18} />}
            onClick={() => setIsImportModalOpen(true)}
            sx={{ textTransform: 'none' }}
          >
            {language === 'he' ? 'ייבוא מהזמנה' : 'Import order'}
          </Button>

          <Button
            variant="contained"
            startIcon={<Plus size={18} />}
            onClick={handleOpenNew}
            sx={{ textTransform: 'none' }}
          >
            {language === 'he' ? 'פרויקט חדש' : 'New project'}
          </Button>
        </Box>
      </Box>

      {gallery.length > 0 && (
        <TextField
          type="search"
          size="small"
          label={he ? 'חיפוש לפי שם או חומר' : 'Search by title or material'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ maxWidth: 450 }}
        />
      )}
      {!!gallery.length && !visible.length && <p>{he ? 'לא נמצאו פרויקטים' : 'No matching projects'}</p>}
      {gallery.length === 0 ? (
        <Card sx={{ p: 6, textAlign: 'center' }}>
          <Typography color="text.secondary">
            {language === 'he'
              ? 'גלריית העבודות ריקה. לחץ למעלה כדי להוסיף את הפרויקט הראשון!'
              : 'The showcase gallery is currently empty. Click above to add your first project!'}
          </Typography>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {visible.map((g) => (
            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={g.id}>
              <Card sx={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Box sx={{ height: 180, position: 'relative', bgcolor: 'background.default' }}>
                  <img
                    src={getImageUrls(g)[0] || g.imageUrl}
                    alt={g.titleEn}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 1 }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      position: 'absolute',
                      top: 12,
                      left: 12,
                      bgcolor: 'white',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      color: 'primary.main',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                    }}
                  >
                    {g.category}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                      {language === 'he' ? g.titleHe : g.titleEn}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {language === 'he' ? g.descHe : g.descEn}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      bgcolor: '#eef3fa',
                      p: 1.5,
                      borderRadius: 1,
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 1,
                      mt: 'auto',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {he ? 'חומר' : 'Material'} <strong style={{ color: '#0b193d' }}>{g.material}</strong>
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {he ? 'מילוי' : 'Infill'} <strong style={{ color: '#0b193d' }}>{g.infill}</strong>
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {he ? 'שכבה' : 'Layer'} <strong style={{ color: '#0b193d' }}>{g.layerHeight}</strong>
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {he ? 'משקל' : 'Weight'} <strong style={{ color: '#0b193d' }}>{g.weight}</strong>
                    </Typography>
                  </Box>

                  <Box
                    sx={{ display: 'flex', gap: 1, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}
                  >
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Edit2 size={14} />}
                      onClick={() => handleEdit(g)}
                      sx={{ flex: 1 }}
                    >
                      {he ? 'עריכה' : 'Edit'}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      aria-label={he ? 'מחיקת פרויקט' : 'Delete project'}
                      onClick={() => onDelete(g.id)}
                      sx={{ minWidth: 'auto', p: 1 }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </Box>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Import Completed/Shipped Orders Dialog */}
      <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')}>
        <Alert severity="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      </Snackbar>
      <Dialog open={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {language === 'he'
            ? 'ייבוא מפרט הדפסה מהזמנות שהושלמו'
            : 'Import Print Specs from Completed Orders'}
        </DialogTitle>
        <DialogContent dividers>
          {completedModels.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">
                {language === 'he'
                  ? 'אין הזמנות שהושלמו או נשלחו עדיין במאגר.'
                  : 'No completed or shipped orders found in print queue.'}
              </Typography>
            </Box>
          ) : (
            <List sx={{ width: '100%', bgcolor: 'background.paper', p: 0 }}>
              {completedModels.map((item, idx) => (
                <React.Fragment key={`${item.orderId}-${idx}`}>
                  <ListItem disablePadding>
                    <ListItemButton onClick={() => handleImportModel(item)}>
                      <ListItemText
                        primary={item.modelName}
                        secondary={
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', mt: 0.5 }}
                          >
                            {language === 'he' ? 'לקוח' : 'Customer'}: <strong>{item.customerName}</strong> |{' '}
                            {item.material} | {item.layerHeight} | {item.infill} | {item.weight} | {item.time}
                          </Typography>
                        }
                      />
                    </ListItemButton>
                  </ListItem>
                  {idx < completedModels.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsImportModalOpen(false)}>
            {language === 'he' ? 'ביטול' : 'Cancel'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={isModalOpen}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') close();
        }}
        maxWidth="sm"
        fullWidth
      >
        <form className="desk-gallery-form" onSubmit={handleSubmit}>
          <DialogTitle>
            {editingItem
              ? he
                ? 'עריכת פרויקט'
                : 'Edit project'
              : he
                ? 'פרויקט חדש לגלריה'
                : 'New gallery project'}
          </DialogTitle>
          <DialogContent dividers>
            <PhotoPicker
              item={formData}
              update={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
              busy={uploading}
              setBusy={setUploading}
              disabled={saving}
            />
            <Grid container spacing={2}>
              {((he ? ['He', 'En'] : ['En', 'He']) as ('He' | 'En')[]).map((lang) => (
                <Grid size={{ xs: 12, sm: 6 }} key={lang}>
                  <TextField
                    fullWidth
                    required
                    label={lang === 'He' ? 'שם הפרויקט בעברית' : 'Project title in English'}
                    value={formData[`title${lang}`] || ''}
                    onChange={(e) => setFormData({ ...formData, [`title${lang}`]: e.target.value })}
                  />
                </Grid>
              ))}
              {((he ? ['He', 'En'] : ['En', 'He']) as ('He' | 'En')[]).map((lang) => (
                <Grid size={{ xs: 12, sm: 6 }} key={'desc' + lang}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label={lang === 'He' ? 'תיאור בעברית' : 'English description'}
                    value={formData[`desc${lang}`] || ''}
                    onChange={(e) => setFormData({ ...formData, [`desc${lang}`]: e.target.value })}
                  />
                </Grid>
              ))}
            </Grid>
            <details className="desk-more">
              <summary>
                {he ? 'מפרט הדפסה וקטגוריה' : 'Print settings and category'} · {formData.material} ·{' '}
                {formData.layerHeight}
              </summary>
              <Grid container spacing={2}>
                {(
                  [
                    ['material', 'חומר', 'Material'],
                    ['layerHeight', 'גובה שכבה', 'Layer height'],
                    ['infill', 'מילוי', 'Infill'],
                    ['weight', 'משקל', 'Weight'],
                    ['time', 'זמן הדפסה', 'Print time'],
                  ] as const
                ).map(([key, il, en]) => (
                  <Grid key={key} size={{ xs: 6, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label={he ? il : en}
                      value={formData[key] || ''}
                      onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    />
                  </Grid>
                ))}
                <Grid size={{ xs: 6, sm: 4 }}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label={he ? 'קטגוריה' : 'Category'}
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as GalleryItem['category'] })
                    }
                  >
                    <MenuItem value="fdm">FDM</MenuItem>
                    <MenuItem value="flexible">{he ? 'גמיש' : 'Flexible'}</MenuItem>
                    <MenuItem value="mechanical">{he ? 'מכני' : 'Mechanical'}</MenuItem>
                    <MenuItem value="artistic">{he ? 'אמנותי' : 'Artistic'}</MenuItem>
                  </TextField>
                </Grid>
              </Grid>
            </details>
          </DialogContent>
          {saveError && <Alert severity="error">{saveError}</Alert>}
          <DialogActions>
            <Button type="button" disabled={saving || uploading} onClick={close}>
              {he ? 'ביטול' : 'Cancel'}
            </Button>
            <Button type="submit" variant="contained" disabled={saving || uploading}>
              {saving
                ? he
                  ? 'שומר…'
                  : 'Saving…'
                : editingItem
                  ? he
                    ? 'שמירת שינויים'
                    : 'Save changes'
                  : he
                    ? 'פרסום בגלריה'
                    : 'Publish to gallery'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};
