import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ children, title }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { user, logout, isAdmin, isInfluencer } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const menuItems = isAdmin
    ? [
        { name: 'Dashboard', href: '/dashboard', icon: '📊' },
        { name: 'Influencers', href: '/influencers', icon: '👥' },
        { name: 'Sales', href: '/sales', icon: '💰' },
        { name: 'Payments', href: '/payments', icon: '💳' },
        { name: 'Analytics', href: '/analytics', icon: '📈' },
        { name: 'AI Insights', href: '/ai-insights', icon: '🤖' },
      ]
    : [
        { name: 'Dashboard', href: '/dashboard', icon: '📊' },
        { name: 'My Profile', href: '/profile', icon: '👤' },
        { name: 'My Sales', href: '/my-sales', icon: '💰' },
        { name: 'Payments', href: '/my-payments', icon: '💳' },
      ];

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      <aside style={{ ...styles.sidebar, width: sidebarOpen ? '250px' : '70px' }}>
        <div style={styles.logo}>
          {sidebarOpen ? 'Influencer Platform' : 'IP'}
        </div>

        <nav style={styles.nav}>
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                ...styles.navItem,
                background: router.pathname === item.href ? '#4f46e5' : 'transparent',
              }}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {sidebarOpen && <span style={styles.navText}>{item.name}</span>}
            </Link>
          ))}
        </nav>

        <div style={styles.sidebarFooter}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={styles.toggleBtn}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        {/* Header */}
        <header style={styles.header}>
          <h1 style={styles.pageTitle}>{title}</h1>
          <div style={styles.headerRight}>
            <span style={styles.userName}>{user?.name}</span>
            <span style={styles.userRole}>{user?.role}</span>
            <button onClick={handleLogout} style={styles.logoutBtn}>
              Logout
            </button>
          </div>
        </header>

        {/* Content */}
        <div style={styles.content}>{children}</div>
      </main>
    </div>
  );
}

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
  },
  sidebar: {
    background: '#1f2937',
    color: 'white',
    display: 'flex',
    flexDirection: 'column',
    transition: 'width 0.3s',
    position: 'fixed',
    height: '100vh',
    overflow: 'hidden',
  },
  logo: {
    padding: '20px',
    fontSize: '18px',
    fontWeight: '700',
    borderBottom: '1px solid #374151',
  },
  nav: {
    flex: 1,
    padding: '20px 0',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 20px',
    color: 'white',
    transition: 'background 0.2s',
    border: 'none',
    background: 'transparent',
    width: '100%',
    textAlign: 'left',
    cursor: 'pointer',
  },
  navIcon: {
    fontSize: '20px',
    marginRight: '12px',
  },
  navText: {
    fontSize: '14px',
  },
  sidebarFooter: {
    padding: '20px',
    borderTop: '1px solid #374151',
  },
  toggleBtn: {
    background: '#374151',
    color: 'white',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  main: {
    flex: 1,
    marginLeft: '250px',
    background: '#f5f7fa',
    minHeight: '100vh',
  },
  header: {
    background: 'white',
    padding: '20px 30px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #e5e7eb',
  },
  pageTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1f2937',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
  },
  userName: {
    fontWeight: '600',
    color: '#1f2937',
  },
  userRole: {
    fontSize: '12px',
    color: '#6b7280',
    background: '#e5e7eb',
    padding: '4px 10px',
    borderRadius: '20px',
  },
  logoutBtn: {
    background: '#ef4444',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  content: {
    padding: '30px',
  },
};