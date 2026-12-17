import { TextField as SearchField } from '@mui/material';
import React from 'react';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Card,
} from '@mui/material';
import { useLanguage } from '../../../context/LanguageContext';
import { customerKey, type Order } from '../types';

interface CustomersTabProps {
  orders: Order[];
}

export const CustomersTab: React.FC<CustomersTabProps> = ({ orders }) => {
  const { language, formatPrice, direction } = useLanguage();

  const getCustomerLedger = () => {
    const map: Record<string, { name: string; contact: string; ordersCount: number; spend: number }> = {};
    orders.forEach((o) => {
      const key = customerKey(o.customer);
      if (!map[key]) {
        map[key] = {
          name: o.customer.name,
          contact: o.customer.email || o.customer.phone || '—',
          ordersCount: 0,
          spend: 0,
        };
      }
      map[key].ordersCount += 1;
      map[key].spend += o.totalWithVat;
    });
    return Object.values(map).sort((a, b) => b.spend - a.spend);
  };

  const customerLedger = getCustomerLedger();

  const [query, setQuery] = React.useState('');
  const text = query.trim().toLowerCase();
  const matching = text
    ? customerLedger.filter((row) => [row.name, row.contact].join(' ').toLowerCase().includes(text))
    : customerLedger;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          {language === 'he' ? 'לקוחות' : 'Customers'}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {customerLedger.length} {language === 'he' ? 'לקוחות רשומים' : 'Profiles found'}
        </Typography>
      </Box>

      <SearchField
        type="search"
        size="small"
        sx={{ width: '100%', maxWidth: 470 }}
        label={language === 'he' ? 'חיפוש לפי שם או פרטי קשר' : 'Search name or contact details'}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {text && !matching.length ? (
        <Typography color="text.secondary">
          {language === 'he' ? 'אין תוצאות לחיפוש הזה' : 'No matches found'}
        </Typography>
      ) : customerLedger.length === 0 ? (
        <Card sx={{ p: 6, textAlign: 'center' }}>
          <Typography color="text.secondary">
            {language === 'he' ? 'לא נמצאו רשומות לקוחות.' : 'No customer records generated yet.'}
          </Typography>
        </Card>
      ) : (
        <TableContainer component={Card} sx={{ overflowX: 'auto' }}>
          <Table sx={{ minWidth: 650, direction }}>
            <TableHead>
              <TableRow sx={{ bgcolor: '#eef3fa' }}>
                <TableCell>{language === 'he' ? 'שם לקוח' : 'Customer Name'}</TableCell>
                <TableCell>{language === 'he' ? 'פרטי קשר' : 'Contact'}</TableCell>
                <TableCell>{language === 'he' ? 'מספר הזמנות' : 'Total Print Jobs'}</TableCell>
                <TableCell>
                  {language === 'he' ? 'סה"כ רכישות (כולל מע"מ)' : 'Aggregate Spend (incl. VAT)'}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {matching.map((c, idx) => (
                <TableRow key={idx} hover sx={{ '&:hover': { bgcolor: '#e4eaf3' } }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>{c.name}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                    <bdi dir="ltr">{c.contact}</bdi>
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{c.ordersCount}x</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', color: 'success.main' }}>
                    {formatPrice(c.spend)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};
