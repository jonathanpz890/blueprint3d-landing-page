import { useLanguage } from '../../../context/LanguageContext';
import type { Order } from '../types';
import { Plus, Images, ChevronLeft, ChevronRight } from 'lucide-react';
interface Props {
  stats: {
    totalOrders: number;
    pendingOrders: number;
    totalCustomers: number;
    totalRevenue: number;
    totalWeight: number;
    pendingModelingRequests: number;
  };
  orders: Order[];
  onSelect: (order: Order) => void;
  loading: boolean;
}
export function OverviewTab({ stats, orders, onSelect, loading }: Props) {
  const { language, formatPrice } = useLanguage();
  const he = language === 'he';
  const Arrow = he ? ChevronLeft : ChevronRight;
  const jobs = orders
    .filter((o) => !['completed', 'shipped'].includes(o.status))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 6);
  const labels = {
    pending: 'ממתינה',
    slicing: 'בחיתוך',
    printing: 'בהדפסה',
    completed: 'הושלמה',
    shipped: 'נשלחה',
  };
  const statsList = [
    ['orders', he ? 'הזמנות פעילות' : 'Active orders', stats.pendingOrders],
    ['modeling', he ? 'פניות בטיפול' : 'Open requests', stats.pendingModelingRequests],
    ['customers', he ? 'לקוחות' : 'Customers', stats.totalCustomers],
    ['analytics', he ? 'הכנסות מהזמנות שהושלמו' : 'Completed revenue', formatPrice(stats.totalRevenue)],
  ];
  return (
    <div className="desk-overview">
      <div className="desk-title">
        <h1>{he ? 'סקירת הסטודיו' : 'Studio overview'}</h1>
        <div className="desk-actions">
          <a href="/management/products/new">
            <Plus size={18} />
            {he ? 'מוצר חדש' : 'New product'}
          </a>
          <a href="/management/gallery?new=1">
            <Images size={18} />
            {he ? 'פרויקט חדש לגלריה' : 'New gallery project'}
          </a>
        </div>
      </div>
      <div className="desk-stats">
        {statsList.map(([url, title, val]) => (
          <a key={url} href={'/management/' + url}>
            <span>
              {title}
              <Arrow size={16} />
            </span>
            <strong>{loading ? '…' : val}</strong>
          </a>
        ))}
      </div>
      <div className="desk-board">
        <section>
          <header>
            <h2>{he ? 'תור ההדפסה' : 'Print queue'}</h2>
            <a href="/management/orders">{he ? 'כל ההזמנות' : 'All orders'}</a>
          </header>
          {jobs.map((order) => (
            <button key={order.id} onClick={() => onSelect(order)}>
              <span>
                <strong>{order.customer.name}</strong>
                <small>{order.id}</small>
              </span>
              <span>{he ? labels[order.status] : order.status}</span>
              <b>{formatPrice(order.subtotal)}</b>
              <Arrow size={16} />
            </button>
          ))}
          {!jobs.length && (
            <p>
              {loading
                ? he
                  ? 'טוען…'
                  : 'Loading…'
                : he
                  ? 'אין הזמנות פעילות כרגע.'
                  : 'No active orders right now.'}
            </p>
          )}
        </section>
        <section>
          <header>
            <h2>{he ? 'נתוני ייצור' : 'Production'}</h2>
          </header>
          <a href="/management/orders">
            {he ? 'כל ההזמנות' : 'Total orders'}
            <b>{loading ? '…' : stats.totalOrders}</b>
          </a>
          <a href="/management/filaments">
            {he ? 'משקל חומר' : 'Filament used'}
            <b dir="ltr">{loading ? '…' : stats.totalWeight + ' g'}</b>
          </a>
          <a href="/management/analytics">
            {he ? 'צפייה בדוחות' : 'View analytics'}
            <Arrow size={16} />
          </a>
        </section>
      </div>
    </div>
  );
}
