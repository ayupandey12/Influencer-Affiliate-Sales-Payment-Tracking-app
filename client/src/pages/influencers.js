import { useState, useEffect } from 'react';
import { influencerAPI } from '../utils/api';
import DashboardLayout from '../components/DashboardLayout';

export default function Influencers() {
  const [influencers, setInfluencers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInfluencer, setSelectedInfluencer] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    loadInfluencers();
  }, []);

  const loadInfluencers = async () => {
    try {
      const response = await influencerAPI.getAll();
      setInfluencers(response.data);
    } catch (error) {
      console.error('Failed to load influencers:', error);
    } finally {
      setLoading(false);
    }
  };

  const viewAnalytics = async (id) => {
    try {
      const response = await influencerAPI.getAnalytics(id);
      setSelectedInfluencer(id);
      setAnalytics(response.data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Influencers">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Influencers">
      <div style={styles.container}>
        {/* Influencers Table */}
        <div style={styles.tableCard}>
          <h3 style={styles.sectionTitle}>All Influencers</h3>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Email</th>
                <th style={styles.th}>Referral Code</th>
                <th style={styles.th}>Commission %</th>
                <th style={styles.th}>Clicks</th>
                <th style={styles.th}>Sales</th>
                <th style={styles.th}>Revenue</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {influencers.map((inf) => (
                <tr key={inf.id} style={styles.tableRow}>
                  <td style={styles.td}>{inf.name}</td>
                  <td style={styles.td}>{inf.email}</td>
                  <td style={styles.td}>
                    <code style={styles.code}>{inf.referral_code}</code>
                  </td>
                  <td style={styles.td}>{inf.commission_rate}%</td>
                  <td style={styles.td}>{inf.total_clicks}</td>
                  <td style={styles.td}>{inf.total_sales}</td>
                  <td style={styles.td}>${inf.total_revenue}</td>
                  <td style={styles.td}>
                    <button
                      onClick={() => viewAnalytics(inf.id)}
                      style={styles.viewBtn}
                    >
                      View Analytics
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Analytics Panel */}
        {analytics && (
          <div style={styles.analyticsCard}>
            <h3 style={styles.sectionTitle}>Analytics</h3>
            <div style={styles.analyticsGrid}>
              <div style={styles.analyticsStat}>
                <p style={styles.analyticsLabel}>Total Sales</p>
                <h4 style={styles.analyticsValue}>{analytics.summary?.total_sales || 0}</h4>
              </div>
              <div style={styles.analyticsStat}>
                <p style={styles.analyticsLabel}>Total Revenue</p>
                <h4 style={styles.analyticsValue}>${analytics.summary?.total_revenue || 0}</h4>
              </div>
              <div style={styles.analyticsStat}>
                <p style={styles.analyticsLabel}>Total Commission</p>
                <h4 style={styles.analyticsValue}>${analytics.summary?.total_commission || 0}</h4>
              </div>
              <div style={styles.analyticsStat}>
                <p style={styles.analyticsLabel}>Active Days</p>
                <h4 style={styles.analyticsValue}>{analytics.summary?.active_days || 0}</h4>
              </div>
            </div>

            <h4 style={styles.subTitle}>Daily Sales</h4>
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Sales Count</th>
                  <th style={styles.th}>Revenue</th>
                  <th style={styles.th}>Commission</th>
                </tr>
              </thead>
              <tbody>
                {analytics.daily_sales?.map((day, idx) => (
                  <tr key={idx} style={styles.tableRow}>
                    <td style={styles.td}>{day.date}</td>
                    <td style={styles.td}>{day.sales_count}</td>
                    <td style={styles.td}>${day.total_revenue}</td>
                    <td style={styles.td}>${day.total_commission}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
  tableCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  analyticsCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: '20px',
  },
  subTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#1f2937',
    margin: '20px 0',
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
  viewBtn: {
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  analyticsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '20px',
    marginBottom: '20px',
  },
  analyticsStat: {
    background: '#f9fafb',
    padding: '16px',
    borderRadius: '8px',
  },
  analyticsLabel: {
    fontSize: '14px',
    color: '#6b7280',
    margin: 0,
  },
  analyticsValue: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1f2937',
    margin: '8px 0 0 0',
  },
};