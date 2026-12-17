import { useRef, useState, type FormEvent } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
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
import { FileBox, Upload, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { useFilamentPalette } from '../../../hooks/useFilamentPalette';
import { API_BASE } from '../../../utils/api';
import {
  createOrder,
  OrderActionError,
  orderTotal,
  sliceLine,
  updateLine,
  type OrderLine,
  type SendOrderRequest,
} from '../orderActions';
import { customerKey, type Order } from '../types';

type Props = {
  orders: Order[];
  onClose: () => void;
  onCreated: (order: Order) => void;
  send: SendOrderRequest;
};

export function NewOrderDialog({ orders, onClose, onCreated, send }: Props) {
  const { language, formatPrice } = useLanguage();
  const he = language === 'he';
  const palette = useFilamentPalette();
  // Keep the same customer key if a submission needs to be retried.
  const [draftId] = useState(() => crypto.randomUUID());
  const [customer, setCustomer] = useState<Order['customer']>({
    name: '',
    email: '',
    phone: '',
    comments: '',
    manualId: draftId,
  });
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const files = useRef<HTMLInputElement>(null);
  const working = useRef(false);
  const contacts = [...new Map(orders.map((o) => [customerKey(o.customer), o.customer])).values()];
  const materials = ['PLA', 'PETG', 'TPU'].filter((material) =>
    palette.colors.some((c) => c.material.includes(material)),
  );
  const colorsFor = (material: string) => palette.colors.filter((c) => c.material.includes(material));
  const total = orderTotal(lines);
  const colorsValid =
    !palette.error &&
    !palette.loading &&
    lines.every((line) => colorsFor(line.material).some((c) => c.hex === line.color));
  function addFiles(selected: File[]) {
    if (!selected.length || busy) return;
    if (!materials.length) {
      setError(he ? 'אין צבעים זמינים במלאי' : 'No filament colors are available');
      return;
    }
    if (
      selected.length + lines.length > 100 ||
      selected.some(
        (f) =>
          !f.size ||
          !f.name.toLowerCase().endsWith('.stl') ||
          f.name.length > 255 ||
          f.size > 100 * 1024 * 1024,
      )
    ) {
      setError(
        he
          ? 'בחרו עד 100 קובצי STL תקינים, עד 100MB לקובץ.'
          : 'Choose up to 100 non-empty STL files, up to 100 MB each.',
      );
      return;
    }
    const material = materials.find((m) => palette.colors[0].material.includes(m)) || materials[0];
    setLines([
      ...lines,
      ...selected.map((file) => ({
        file,
        id: crypto.randomUUID(),
        material,
        color: colorsFor(material)[0].hex,
        quantity: 1,
        infill: 20,
        layerHeight: 0.2,
      })),
    ]);
    setError('');
  }
  function edit(id: string, patch: Partial<OrderLine>) {
    setLines((prev) => prev.map((line) => (line.id === id ? updateLine(line, patch) : line)));
    setError('');
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (working.current || !lines.length || !colorsValid) return;
    if (customer.name.length > 120) {
      setError(he ? 'שם הלקוח מוגבל ל־120 תווים' : 'Customer names are limited to 120 characters.');
      return;
    }
    if (!customer.name.trim()) {
      setError(he ? 'הזינו שם לקוח' : 'Enter a customer name');
      return;
    }
    working.current = true;
    setError('');
    let calculating = '';
    try {
      if (!total) {
        for (const [index, line] of lines.entries()) {
          if (line.price) continue;
          calculating = line.file.name;
          setBusy((he ? 'חישוב מחיר' : 'Pricing') + ' ' + (index + 1) + ' / ' + lines.length);
          const price = await sliceLine(line, API_BASE, send, he);
          edit(line.id, { price });
        }
        return;
      }
      setBusy(he ? 'יצירת הזמנה…' : 'Creating…');
      const saved = await createOrder({ ...customer, name: customer.name.trim() }, lines, API_BASE, send, he);
      onCreated(saved);
    } catch (err) {
      if (err instanceof OrderActionError && err.code === 'SLICE_JOB_UNAVAILABLE') {
        setLines((prev) => prev.map((line) => ({ ...line, price: undefined })));
        setError(he ? 'תוקף החישוב פג. חשבו מחיר מחדש.' : 'Price expired. Calculate the price again.');
      } else {
        const message = err instanceof Error ? err.message : he ? 'הפעולה נכשלה' : 'Request failed';
        setError(calculating ? calculating + ' — ' + message : message);
      }
    } finally {
      working.current = false;
      setBusy('');
    }
  }
  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={(_, reason) => {
        if (!busy && reason === 'escapeKeyDown') onClose();
      }}
      aria-labelledby="new-order-title"
      slotProps={{
        paper: { sx: { m: { xs: 1, sm: 3 }, width: 'calc(100% - 16px)', maxHeight: 'calc(100dvh - 24px)' } },
      }}
    >
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <DialogTitle id="new-order-title" sx={{ fontWeight: 700, fontSize: 24 }}>
          {he ? 'הזמנה חדשה' : 'New order'}
        </DialogTitle>
        <DialogContent dividers sx={{ px: { xs: 2, sm: 3 } }}>
          <Stack spacing={2}>
            <Typography component="h3" sx={{ fontWeight: 700 }}>
              {he ? 'פרטי לקוח' : 'Customer details'}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <Autocomplete
                freeSolo
                disabled={!!busy}
                options={contacts}
                inputValue={customer.name}
                getOptionLabel={(c) => (typeof c === 'string' ? c : c.name)}
                getOptionKey={(c) => (typeof c === 'string' ? c : customerKey(c))}
                filterOptions={(options, { inputValue }) =>
                  options
                    .filter((c) =>
                      [c.name, c.email, c.phone].join(' ').toLowerCase().includes(inputValue.toLowerCase()),
                    )
                    .slice(0, 12)
                }
                onInputChange={(_, name, reason) => {
                  if (reason === 'input' || reason === 'clear')
                    setCustomer((prev) => ({
                      ...prev,
                      name,
                      manualId: draftId,
                      ...(reason === 'clear' ? { email: '', phone: '' } : {}),
                    }));
                }}
                onChange={(_, c) => {
                  if (c && typeof c === 'object')
                    setCustomer((prev) => ({
                      ...prev,
                      name: c.name,
                      email: c.email,
                      phone: c.phone || '',
                      manualId: c.manualId ?? draftId,
                    }));
                }}
                renderOption={(props, c) => {
                  const { key, ...rest } = props;
                  return (
                    <li key={key} {...rest}>
                      <div>
                        {c.name}
                        <Typography variant="body2" color="text.secondary" dir="ltr">
                          {c.email || c.phone}
                        </Typography>
                      </div>
                    </li>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    label={he ? 'שם לקוח חדש או קיים' : 'New or existing customer'}
                    size="small"
                  />
                )}
              />
              <TextField
                size="small"
                disabled={!!busy}
                type="email"
                label={he ? 'דוא״ל (לא חובה)' : 'Email (optional)'}
                value={customer.email}
                onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                slotProps={{ htmlInput: { dir: 'ltr', maxLength: 254 } }}
              />
              <TextField
                size="small"
                disabled={!!busy}
                type="tel"
                label={he ? 'טלפון' : 'Phone'}
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                slotProps={{ htmlInput: { dir: 'ltr', maxLength: 50 } }}
              />
              <TextField
                size="small"
                disabled={!!busy}
                multiline
                maxRows={4}
                label={he ? 'הערות' : 'Notes'}
                value={customer.comments}
                onChange={(e) => setCustomer({ ...customer, comments: e.target.value })}
                slotProps={{ htmlInput: { maxLength: 4000 } }}
              />
            </Box>
            <Typography component="h3" sx={{ fontWeight: 700 }}>
              {he ? 'קבצים להדפסה' : 'Print files'}
            </Typography>
            {lines.map((line) => {
              const patch = (p: Partial<OrderLine>) => edit(line.id, p);
              const colors = colorsFor(line.material);
              return (
                <Box
                  key={line.id}
                  sx={{ p: 1.75, border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <FileBox size={19} color="#173fde" />
                    <Typography dir="auto" sx={{ flex: 1, overflowWrap: 'anywhere', fontWeight: 700 }}>
                      {line.file.name}
                    </Typography>
                    {line.price && line.quantity > 0 && (
                      <strong>{formatPrice(line.price.unit * line.quantity)}</strong>
                    )}
                    <IconButton
                      size="small"
                      disabled={!!busy}
                      aria-label={(he ? 'הסרת ' : 'Remove ') + line.file.name}
                      onClick={() => {
                        setLines(lines.filter((l) => l.id !== line.id));
                        setError('');
                      }}
                    >
                      <X size={18} />
                    </IconButton>
                  </Box>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: 'minmax(0, 1fr) minmax(0, 1fr)', sm: '1fr 1.5fr 1fr' },
                      gap: 1.5,
                    }}
                  >
                    <TextField
                      select
                      size="small"
                      disabled={!!busy}
                      label={he ? 'חומר' : 'Material'}
                      value={line.material}
                      onChange={(e) =>
                        patch({ material: e.target.value, color: colorsFor(e.target.value)[0].hex })
                      }
                    >
                      {materials.map((m) => (
                        <MenuItem key={m} value={m}>
                          {m}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      size="small"
                      disabled={!!busy}
                      label={he ? 'צבע' : 'Color'}
                      value={line.color}
                      onChange={(e) => patch({ color: e.target.value })}
                    >
                      {colors.map((c) => (
                        <MenuItem key={c.id} value={c.hex}>
                          <span
                            style={{
                              display: 'inline-block',
                              verticalAlign: 'middle',
                              width: 15,
                              height: 15,
                              background: c.hex,
                              border: '1px solid #0003',
                              borderRadius: '50%',
                              marginInlineEnd: 6,
                            }}
                          />
                          {he ? c.nameHe : c.nameEn}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      size="small"
                      required
                      disabled={!!busy}
                      label={he ? 'כמות' : 'Quantity'}
                      type="number"
                      value={line.quantity || ''}
                      onChange={(e) => patch({ quantity: Number(e.target.value) })}
                      slotProps={{ htmlInput: { min: 1, max: 100, step: 1 } }}
                    />
                  </Box>
                  <details style={{ marginTop: 12 }}>
                    <summary style={{ fontSize: 14, cursor: 'pointer', color: '#173fde' }}>
                      {he ? 'הגדרות הדפסה' : 'Print settings'} · {line.layerHeight} mm · {line.infill}%
                    </summary>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mt: 2 }}>
                      <TextField
                        select
                        size="small"
                        disabled={!!busy}
                        label={he ? 'גובה שכבה' : 'Layer height'}
                        value={line.layerHeight}
                        onChange={(e) => patch({ layerHeight: Number(e.target.value) })}
                      >
                        {[0.12, 0.2, 0.28].map((h) => (
                          <MenuItem key={h} value={h}>
                            {h} mm
                          </MenuItem>
                        ))}
                      </TextField>
                      <TextField
                        size="small"
                        select
                        disabled={!!busy}
                        label={he ? 'מילוי' : 'Infill'}
                        value={line.infill}
                        onChange={(e) => patch({ infill: Number(e.target.value) })}
                      >
                        {[10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100].map((i) => (
                          <MenuItem key={i} value={i}>
                            {i}%
                          </MenuItem>
                        ))}
                      </TextField>
                    </Box>
                  </details>
                </Box>
              );
            })}
            <input
              hidden
              ref={files}
              type="file"
              accept=".stl"
              multiple
              onChange={(e) => {
                addFiles(Array.from(e.target.files || []));
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="desk-drop"
              disabled={!!busy || !materials.length || palette.loading || palette.error}
              onClick={() => files.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addFiles(Array.from(e.dataTransfer.files));
              }}
            >
              <Upload size={20} />
              {he ? 'הוספת קובצי STL' : 'Add STL files'}
              <small>{he ? 'עד 100MB לקובץ' : 'Up to 100 MB each'}</small>
            </button>
            {palette.loading ? (
              <Typography role="status">{he ? 'טעינת צבעים…' : 'Loading colors…'}</Typography>
            ) : (
              (!materials.length || palette.error || !colorsValid) && (
                <Alert
                  severity="warning"
                  action={<Button onClick={palette.reload}>{he ? 'רענון' : 'Refresh'}</Button>}
                >
                  {he ? 'בדקו זמינות חומרים וצבעים.' : 'Check material and color availability.'}
                </Alert>
              )
            )}
          </Stack>
        </DialogContent>
        {error && (
          <Alert severity="error" sx={{ overflowWrap: 'anywhere' }}>
            {error}
          </Alert>
        )}
        {total && (
          <Box
            role="status"
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              px: 3,
              pt: 1.5,
            }}
          >
            <Typography>{he ? 'סה״כ כולל מע״מ' : 'Total incl. VAT'}</Typography>
            <Typography variant="h6" color="primary">
              {formatPrice(total.total)}
            </Typography>
          </Box>
        )}
        <DialogActions sx={{ px: 2, py: 1.5 }}>
          <Button type="button" disabled={!!busy} onClick={onClose}>
            {he ? 'ביטול' : 'Cancel'}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!!busy || !lines.length || !colorsValid}
            startIcon={busy ? <CircularProgress size={16} /> : undefined}
          >
            {busy || (total ? (he ? 'יצירת הזמנה' : 'Create order') : he ? 'חישוב מחיר' : 'Calculate price')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
