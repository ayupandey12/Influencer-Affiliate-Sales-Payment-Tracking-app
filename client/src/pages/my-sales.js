import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { salesAPI, influencerAPI } from '../utils/api';
import DashboardLayout from '../components/DashboardLayout';

export default function MySales() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [influencer, setInfluencer] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Get influencer data
      const infRes = await influencerAPI.getAll();
      const myData = infRes.data.find(i => i.user_id === user?.id);
      setInfluencer(myData);

      if (myData) {
        const salesRes = await salesAPI.getAll({ influencer_id: myData.id });
        setSales(salesRes.data);
      }
    } catch (error) {
      console.error('Failed to load sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      completed: { background: '#d1fae5', color: '#065f46' },
      pending: { background: '#fef3c7', color: '#92400e' },
      refunded: { background: '#fee2e2', color: '#991b1b' },
      cancelled: { background: '#e5e7eb', color: '#374151' },
    };
    return (
      <span style={{ ...styles.badge, ...styles[status] }}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <DashboardLayout title="My Sales">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Calculate totals
  const totalSales = sales.filter(s => s.status === 'completed').length;
  const totalRevenue = sales
    .filter(s => s.status === 'completed')
    .reduce((sum, s) => sum + parseFloat(s.amount), 0);
  const totalCommission = sales
    .filter(s => s.status === 'completed')
    .reduce((sum, s) => sum + parseFloat(s.commission_amount), 0);

  return (
    <DashboardLayout title="My Sales">
      <div style={styles.container}>
        {/* Summary Cards */}
        <div style={styles.summaryGrid}>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Total Sales</p>
            <h3 style={styles.summaryValue}>{totalSales}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Total Revenue</p>
            <h3 style={styles.summaryValue}>${totalRevenue.toFixed(2)}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Total Commission</p>
            <h3 style={styles.summaryValue}>${totalCommission.toFixed(2)}</h3>
          </div>
        </div>

        {/* Sales Table */}
        <div style={styles.tableCard}>
          <h3 style={styles.cardTitle}>Sales History</h3>
          {sales.length > 0 ? (
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={styles.th}>Order ID</th>
                  <th style={styles.th}>Product</th>
                  <th style={styles.th}>Amount</th>
                  <th style={styles.th}>Commission</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Date</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id} style={styles.tableRow}>
                    <td style={styles.td}>
                      <code style={styles.code}>{sale.order_id}</code>
                    </td>
                    <td style={styles.td}>{sale.product_name || '-'}</td>
                    <td style={styles.td}>${sale.amount}</td>
                    <td style={styles.td}>${sale.commission_amount}</td>
                    <td style={styles.td}>{getStatusBadge(sale.status)}</td>
                    <td style={styles.td}>
                      {new Date(sale.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={styles.emptyState}>
              <p>No sales recorded yet. Share your referral code to start earning!</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

const styles = {
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '400px',
  },
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px',
  },
  summaryCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  summaryLabel: {
    fontSize: '14px',
    color: '#6b7280',
    margin: 0,
  },
  summaryValue: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1f2937',
    margin: '8px 0 0 0',
  },
  tableCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: '16px',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  tableHeader: {
    background: '#f9fafb',
  },
  th: {
    padding: '12px 16px',
    textAlign: 'left',
    fontWeight: '600',
    color: '#374151',
    borderBottom: '2px solid #e5e7eb',
  },
  tableRow: {
    borderBottom: '1px solid #e5e7eb',
  },
  td: {
    padding: '12px 16px',
    color: '#1f2937',
  },
  code: {
    background: '#e5e7eb',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
  },
  badge: {
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  emptyState: {
    padding: '40px',
    textAlign: 'center',
    color: '#6b7280',
  },
};