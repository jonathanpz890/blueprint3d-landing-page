import { NewOrderDialog } from '../components/NewOrderDialog';
import { deleteOrder } from '../orderActions';
import { adminFetch } from '../../../utils/adminFetch';
import React, { useState, useEffect } from 'react';
import {
  Box,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Snackbar,
  TextField as SearchField,
  Tooltip,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Card,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import { RefreshCw, List, LayoutGrid, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import type { Order } from '../types';
import { parseSTLAsync, type STLModelData } from '../../../components/STLParser';
import { ModelViewer } from '../../../components/ModelViewer';
import { API_BASE } from '../../../utils/api';

interface OrderRowPreviewProps {
  model:
    | {
        fileKey?: string;
        color: string;
        material: string;
      }
    | undefined;
  orderId: string;
  token: string;
}

const OrderRowPreview: React.FC<OrderRowPreviewProps> = ({ model, orderId, token }) => {
  const [modelData, setModelData] = useState<STLModelData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!model || !model.fileKey) return;
    const fetchAndParse = async () => {
      setLoading(true);
      try {
        const res = await adminFetch(
          `${API_BASE}/orders/${encodeURIComponent(orderId)}/models/${encodeURIComponent(model.fileKey!)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!res.ok) throw new Error('File not found');
        const buffer = await res.arrayBuffer();
        setModelData(await parseSTLAsync(buffer));
      } catch (err) {
        console.error('Row preview parse error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAndParse();
  }, [model, orderId, token]);

  if (!model || !model.fileKey) {
    return (
      <Box
        sx={{
          width: 50,
          height: 50,
          borderRadius: 2,
          bgcolor: '#eef3fa',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px dashed #e4eaf3',
        }}
      >
        <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary' }}>N/A</Typography>
      </Box>
    );
  }

  if (loading || !modelData) {
    return (
      <Box
        sx={{
          width: 50,
          height: 50,
          borderRadius: 2,
          bgcolor: '#eef3fa',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid #e4eaf3',
        }}
      >
        <RefreshCw size={12} className="animate-spin" style={{ color: '#f97316' }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: 50,
        height: 50,
        borderRadius: 2,
        bgcolor: '#ffffff',
        overflow: 'hidden',
        border: '1px solid #eef3fa',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ModelViewer
        data={modelData}
        color={model.color}
        materialType={model.material === 'TPU' ? 'matte' : 'glossy'}
        autoRotate={false}
        showGrid={false}
        showBoundingBox={false}
        showHelpText={false}
        isMinimal
      />
    </Box>
  );
};

interface OrdersTabProps {
  orders: Order[];
  onCreated: (order: Order) => void;
  onDeleted: (id: string) => void;
  loading: boolean;
  onSelectOrder: (order: Order) => void;
  onUpdateStatus?: (orderId: string, newStatus: string) => Promise<void>;
  token: string;
}

const COLUMNS: { status: Order['status']; labelEn: string; labelHe: string; color: string }[] = [
  { status: 'pending', labelEn: 'Pending', labelHe: 'ממתין', color: '#64748b' },
  { status: 'slicing', labelEn: 'Slicing', labelHe: 'סלייסינג', color: '#0ea5e9' },
  { status: 'printing', labelEn: 'Printing', labelHe: 'בהדפסה', color: '#f59e0b' },
  { status: 'completed', labelEn: 'Completed', labelHe: 'הושלם', color: '#10b981' },
  { status: 'shipped', labelEn: 'Shipped', labelHe: 'נשלח', color: '#10b981' },
];

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  onSelectOrder,
  onUpdateStatus,
  token,
  onCreated,
  onDeleted,
  loading,
}) => {
  const { language, formatPrice, direction } = useLanguage();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const fileCount = (n: number) => (n === 1 ? (he ? 'קובץ אחד' : '1 file') : n + (he ? ' קבצים' : ' files'));
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'shipped':
        return 'success';
      case 'printing':
        return 'warning';
      default:
        return 'primary';
    }
  };

  const handleDragStart = (e: React.DragEvent, orderId: string) => {
    e.dataTransfer.setData('text/plain', orderId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDragEnter = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    setDragOverCol(status);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: Order['status']) => {
    e.preventDefault();
    setDragOverCol(null);
    const orderId = e.dataTransfer.getData('text/plain');
    if (orderId && onUpdateStatus) {
      await onUpdateStatus(orderId, targetStatus);
    }
  };

  const [query, setQuery] = React.useState('');
  const he = language === 'he';
  const [creating, setCreating] = useState(false);
  const [target, setTarget] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [notice, setNotice] = useState('');
  function send(url: string, init: RequestInit) {
    const headers = new Headers(init.headers);
    headers.set('Authorization', 'Bearer ' + token);
    return adminFetch(url, { ...init, headers });
  }
  async function confirmDelete() {
    if (!target || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteOrder(target.id, API_BASE, send, he);
      onDeleted(target.id);
      setTarget(null);
      setNotice(he ? 'ההזמנה נמחקה' : 'Order deleted');
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : he ? 'לא ניתן למחוק את ההזמנה' : 'Could not delete order',
      );
    } finally {
      setDeleting(false);
    }
  }
  const deleteButton = (order: Order) => (
    <Tooltip title={he ? 'מחיקת הזמנה' : 'Delete order'}>
      <IconButton
        disabled={loading}
        size="small"
        aria-label={(he ? 'מחיקת הזמנה ' : 'Delete order ') + order.id}
        sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: '#ffeded' } }}
        onClick={(e) => {
          e.stopPropagation();
          setDeleteError('');
          setTarget(order);
        }}
      >
        <Trash2 size={18} />
      </IconButton>
    </Tooltip>
  );
  const text = query.trim().toLowerCase();
  const matching = text
    ? orders.filter((row) =>
        [row.id, row.customer.name, row.customer.phone, row.customer.email, ...row.models.map((m) => m.name)]
          .join(' ')
          .toLowerCase()
          .includes(text),
      )
    : orders;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Title & View Toggle Header */}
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
            {language === 'he' ? 'תור ההדפסה' : 'Print queue'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {orders.length} {language === 'he' ? 'עבודות במאגר' : 'orders'}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button
            variant="contained"
            disabled={loading}
            startIcon={<Plus size={18} />}
            onClick={() => setCreating(true)}
          >
            {he ? 'הזמנה חדשה' : 'New order'}
          </Button>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(_, value) => value && setViewMode(value)}
            size="small"
            aria-label="View Mode"
          >
            <ToggleButton value="list" aria-label="List View">
              <List
                size={16}
                style={{ marginRight: direction === 'rtl' ? 0 : 6, marginLeft: direction === 'rtl' ? 6 : 0 }}
              />
              {language === 'he' ? 'תצוגת רשימה' : 'List View'}
            </ToggleButton>
            <ToggleButton value="kanban" aria-label="Kanban Board">
              <LayoutGrid
                size={16}
                style={{ marginRight: direction === 'rtl' ? 0 : 6, marginLeft: direction === 'rtl' ? 6 : 0 }}
              />
              {language === 'he' ? 'לוח קנבן' : 'Kanban Board'}
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {creating && (
        <NewOrderDialog
          orders={orders}
          send={send}
          onClose={() => setCreating(false)}
          onCreated={(order) => {
            onCreated(order);
            setCreating(false);
            setQuery('');
            setNotice(he ? 'ההזמנה נוספה לתור ההדפסה' : 'Order added to the print queue');
          }}
        />
      )}
      <Dialog
        open={!!target}
        onClose={() => {
          if (!deleting) setTarget(null);
        }}
        fullWidth
        maxWidth="xs"
        aria-labelledby="delete-order-title"
        aria-describedby="delete-order-description"
      >
        <DialogTitle id="delete-order-title">{he ? 'למחוק את ההזמנה?' : 'Delete this order?'}</DialogTitle>
        <DialogContent>
          {target && (
            <Box sx={{ mb: 2, overflowWrap: 'anywhere' }}>
              <Typography sx={{ fontWeight: 700 }}>
                {target.customer.name} · {formatPrice(target.totalWithVat)}
              </Typography>
              <bdi dir="ltr">{target.id}</bdi>
            </Box>
          )}
          <Typography id="delete-order-description" color="text.secondary">
            {he
              ? 'ההזמנה תימחק לצמיתות. לא ניתן לבטל את הפעולה.'
              : 'This permanently deletes the order. This action cannot be undone.'}
          </Typography>
          {deleteError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button autoFocus disabled={deleting} onClick={() => setTarget(null)}>
            {he ? 'ביטול' : 'Cancel'}
          </Button>
          <Button disabled={deleting} color="error" variant="contained" onClick={confirmDelete}>
            {deleting ? (he ? 'מחיקה…' : 'Deleting…') : he ? 'מחיקת הזמנה' : 'Delete order'}
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')}>
        <Alert severity="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      </Snackbar>
      <SearchField
        type="search"
        size="small"
        sx={{ width: '100%', maxWidth: 470 }}
        label={language === 'he' ? 'חיפוש לפי לקוח, מספר הזמנה או דגם' : 'Search customer, order ID or model'}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {text && !matching.length ? (
        <Typography color="text.secondary">
          {language === 'he' ? 'אין תוצאות לחיפוש הזה' : 'No matches found'}
        </Typography>
      ) : orders.length === 0 ? (
        <Card sx={{ p: 6, textAlign: 'center' }}>
          <Typography color="text.secondary">
            {language === 'he' ? 'לא נמצאו הזמנות הדפסה במערכת.' : 'No print jobs submitted yet.'}
          </Typography>
        </Card>
      ) : viewMode === 'list' ? (
        /* LIST VIEW */
        <TableContainer className="desk-orders" component={Card} sx={{ overflowX: 'auto' }}>
          <Table sx={{ minWidth: 650, direction }}>
            <TableHead>
              <TableRow sx={{ bgcolor: '#eef3fa' }}>
                <TableCell>{language === 'he' ? 'מזהה' : 'Job ID'}</TableCell>
                <TableCell>{language === 'he' ? 'לקוח' : 'Customer'}</TableCell>
                <TableCell>{language === 'he' ? 'פרטים' : 'Config'}</TableCell>
                <TableCell>{language === 'he' ? 'מחיר' : 'Price'}</TableCell>
                <TableCell>{language === 'he' ? 'סטטוס' : 'Status'}</TableCell>
                <TableCell align="center">{language === 'he' ? 'תצוגה מקדימה' : 'Preview'}</TableCell>
                <TableCell align="center" sx={{ width: 64 }}>
                  {he ? 'פעולות' : 'Actions'}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {matching.map((o) => (
                <TableRow
                  key={o.id}
                  hover
                  onClick={() => onSelectOrder(o)}
                  sx={{
                    cursor: 'pointer',
                    '&:hover': { bgcolor: '#e4eaf3' },
                  }}
                >
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                    <bdi dir="ltr">{o.id}</bdi>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                      {o.customer.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {o.customer.email || o.customer.phone}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{fileCount(o.models.length)}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {o.models
                        .map((m) => m.material)
                        .filter((v, i, a) => a.indexOf(v) === i)
                        .join(', ')}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold', color: 'success.main' }}>
                    {formatPrice(o.totalWithVat)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={
                        he
                          ? COLUMNS.find((col) => col.status === o.status)?.labelHe || o.status
                          : o.status.toUpperCase()
                      }
                      size="small"
                      color={getStatusColor(o.status)}
                      sx={{ fontWeight: 'bold', fontSize: '0.65rem' }}
                    />
                  </TableCell>
                  <TableCell
                    align="center"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectOrder(o);
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <OrderRowPreview model={o.models?.[0]} orderId={o.id} token={token} />
                    </Box>
                  </TableCell>
                  <TableCell align="center">{deleteButton(o)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        /* KANBAN BOARD VIEW */
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 2,
            overflowX: 'auto',
            pb: 2,
            minHeight: '60vh',
            direction,
          }}
        >
          {COLUMNS.map((col) => {
            const colOrders = matching.filter((o) => o.status === col.status);
            const isDraggedOver = dragOverCol === col.status;

            return (
              <Box
                key={col.status}
                onDragOver={handleDragOver}
                onDragEnter={(e) => handleDragEnter(e, col.status)}
                onDrop={(e) => handleDrop(e, col.status)}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: isDraggedOver ? 'rgba(249, 115, 22, 0.08)' : '#eef3fa',
                  border: '1px solid',
                  borderColor: isDraggedOver ? 'primary.main' : '#e4eaf3',
                  transition: 'all 0.2s ease',
                  minWidth: 200,
                  height: '100%',
                }}
              >
                {/* Column Header */}
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '2px solid',
                    borderBottomColor: col.color,
                    pb: 1,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: col.color }}>
                    {language === 'he' ? col.labelHe : col.labelEn}
                  </Typography>
                  <Chip
                    label={colOrders.length}
                    size="small"
                    sx={{ bgcolor: '#e4eaf3', fontWeight: 'bold', fontSize: '0.7rem' }}
                  />
                </Box>

                {/* Cards List */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1, overflowY: 'auto' }}>
                  {colOrders.map((order) => (
                    <Card
                      key={order.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, order.id)}
                      onClick={() => onSelectOrder(order)}
                      sx={{
                        p: 1.5,
                        cursor: 'grab',
                        bgcolor: '#e4eaf3',
                        border: '1px solid #e4eaf3',
                        '&:hover': {
                          bgcolor: '#e4eaf3',
                          borderColor: 'primary.main',
                          boxShadow: '0 4px 12px #eef3fa',
                        },
                        '&:active': { cursor: 'grabbing' },
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'start',
                          mb: 1,
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: 'monospace', fontWeight: 'bold', color: 'text.secondary' }}
                        >
                          #{order.id.slice(-4).toUpperCase()}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                          {formatPrice(order.totalWithVat)}
                        </Typography>
                      </Box>

                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 'bold',
                          mb: 0.5,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {order.customer.name}
                      </Typography>

                      <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}
                      >
                        {fileCount(order.models.length)} | {order.models[0]?.material}
                      </Typography>

                      <Box
                        sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}
                      >
                        <OrderRowPreview model={order.models?.[0]} orderId={order.id} token={token} />
                        {deleteButton(order)}
                      </Box>
                    </Card>
                  ))}
                  {colOrders.length === 0 && (
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px dashed #e4eaf3',
                        borderRadius: 2,
                        height: 100,
                        opacity: 0.3,
                      }}
                    >
                      <Typography variant="caption">
                        {language === 'he' ? 'גרור לכאן' : 'Drag here'}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
