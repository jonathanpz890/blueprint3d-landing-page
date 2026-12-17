import type { ManagementTab } from '../../routes';
import React, { useState } from 'react';
import { StudioLogo } from '../../components/StudioLogo';
import { managementPath } from '../../routes';
import './desk.css';
import { Drawer, LinearProgress } from '@mui/material';
import {
  Store,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Layers,
  Image as ImageIcon,
  LogOut,
  RefreshCw,
  Menu,
  PenTool,
  BarChart2,
  Package,
  Newspaper,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ManagementLayoutProps {
  activeTab: string;

  pendingOrdersCount: number;
  pendingModelingCount?: number;
  onLogout: () => void;
  onRefresh: () => void;
  onStorefront: () => void;
  dataLoading: boolean;
  children: React.ReactNode;
}

export const ManagementLayout: React.FC<ManagementLayoutProps> = ({
  activeTab,
  pendingOrdersCount,
  pendingModelingCount = 0,
  onLogout,
  onRefresh,
  onStorefront,
  dataLoading,
  children,
}) => {
  const { language, direction, toggleLanguage } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  const menuItems: Array<{
    id: ManagementTab;
    icon: React.ReactNode;
    labelHe: string;
    labelEn: string;
    badge?: number;
  }> = [
    { id: 'overview', icon: <LayoutDashboard size={20} />, labelHe: 'לוח בקרה', labelEn: 'Overview' },
    {
      id: 'orders',
      icon: <ShoppingBag size={20} />,
      labelHe: 'הזמנות',
      labelEn: 'Print Jobs',
      badge: pendingOrdersCount,
    },
    {
      id: 'modeling',
      icon: <PenTool size={20} />,
      labelHe: 'פניות ומידול',
      labelEn: 'Requests',
      badge: pendingModelingCount,
    },
    { id: 'customers', icon: <Users size={20} />, labelHe: 'לקוחות', labelEn: 'Customers' },
    { id: 'filaments', icon: <Layers size={20} />, labelHe: 'מלאי פילמנט', labelEn: 'Filaments' },
    { id: 'gallery', icon: <ImageIcon size={20} />, labelHe: 'גלריית עבודות', labelEn: 'Gallery' },
    { id: 'products', icon: <Package size={20} />, labelHe: 'מוצרים', labelEn: 'Products' },
    { id: 'articles', icon: <Newspaper size={20} />, labelHe: 'מאמרים', labelEn: 'Articles' },
    { id: 'analytics', icon: <BarChart2 size={20} />, labelHe: 'אנליטיקס', labelEn: 'Analytics' },
  ];

  const he = language === 'he';
  const groups: [string, ManagementTab[]][] = [
    [he ? 'עבודה שוטפת' : 'Operations', ['overview', 'orders', 'modeling', 'customers']],
    [he ? 'חנות ותוכן' : 'Store & content', ['products', 'gallery', 'filaments', 'articles']],
    [he ? 'דוחות' : 'Reports', ['analytics']],
  ];
  const current = menuItems.find((item) => item.id === activeTab)!;
  const navigation = (
    <>
      <a className="desk-brand" href="/management">
        <StudioLogo />
      </a>
      <nav>
        {groups.map(([name, ids]) => (
          <section key={name}>
            <h2>{name}</h2>
            {ids.map((id) => {
              const item = menuItems.find((entry) => entry.id === id)!;
              return (
                <a key={id} href={managementPath(id)} aria-current={activeTab === id ? 'page' : undefined}>
                  {item.icon}
                  {he ? item.labelHe : item.labelEn}
                  {!!item.badge && <b>{item.badge}</b>}
                </a>
              );
            })}
          </section>
        ))}
      </nav>
      <button className="desk-logout" onClick={onLogout}>
        <LogOut size={18} />
        {he ? 'יציאה' : 'Sign out'}
      </button>
    </>
  );
  return (
    <div className="desk" dir={direction}>
      <aside className="desk-side">{navigation}</aside>
      <Drawer anchor={he ? 'right' : 'left'} open={mobileOpen} onClose={handleDrawerToggle}>
        <div dir={direction} className="desk-side desk-mobile">
          {navigation}
        </div>
      </Drawer>
      <div className="desk-body">
        <header className="desk-bar">
          <button className="desk-menu" aria-label={he ? 'תפריט' : 'Menu'} onClick={handleDrawerToggle}>
            <Menu size={21} />
          </button>
          <strong>{he ? current.labelHe : current.labelEn}</strong>
          <button onClick={onRefresh} aria-label={he ? 'רענון' : 'Refresh'} disabled={dataLoading}>
            <RefreshCw className={dataLoading ? 'animate-spin' : ''} size={17} />
          </button>
          <button onClick={toggleLanguage}>{he ? 'EN' : 'עברית'}</button>
          <button onClick={onStorefront}>
            <Store size={17} />
            <span>{he ? 'לאתר' : 'Storefront'}</span>
          </button>
        </header>
        {dataLoading && <LinearProgress className="desk-loading" />}
        <main className="desk-main">{children}</main>
      </div>
    </div>
  );
};
