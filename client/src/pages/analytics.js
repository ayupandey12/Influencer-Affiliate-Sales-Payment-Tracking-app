import { useState, useEffect } from 'react';
import { salesAPI } from '../utils/api'; 
import DashboardLayout from '../components/DashboardLayout';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function Analytics() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await salesAPI.getSummary();
      setSummary(response.data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Analytics">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Sales over time chart
  const salesChartData = {
    labels: summary?.daily_sales?.map(s => s.date) || [],
    datasets: [
      {
        label: 'Revenue',
        data: summary?.daily_sales?.map(s => s.revenue) || [],
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.4,
        yAxisID: 'y',
      },
      {
        label: 'Sales Count',
        data: summary?.daily_sales?.map(s => s.sales_count) || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4,
        yAxisID: 'y1',
      },
    ],
  };

  // Top influencers chart
  const topInfluencersData = {
    labels: summary?.top_influencers?.map(i => i.influencer_name) || [],
    datasets: [
      {
        label: 'Revenue',
        data: summary?.top_influencers?.map(i => i.revenue) || [],
        backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
        borderWidth: 0,
      },
    ],
  };

  return (
    <DashboardLayout title="Analytics">
      <div style={styles.container}>
        {/* Summary Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Total Sales</p>
            <h3 style={styles.statValue}>{summary?.summary?.total_sales || 0}</h3>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Total Revenue</p>
            <h3 style={styles.statValue}>${summary?.summary?.total_revenue || 0}</h3>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Total Commission</p>
            <h3 style={styles.statValue}>${summary?.summary?.total_commission || 0}</h3>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Active Influencers</p>
            <h3 style={styles.statValue}>{summary?.summary?.active_influencers || 0}</h3>
          </div>
        </div>

        {/* Charts */}
        <div style={styles.chartsGrid}>
          {/* Sales Over Time */}
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Sales & Revenue Over Time</h3>
            <div style={styles.chartContainer}>
              <Line
                data={salesChartData}
                options={{
                  responsive: true,
                  interaction: {
                    mode: 'index',
                    intersect: false,
                  },
                  plugins: {
                    legend: { position: 'top' },
                  },
                  scales: {
                    y: {
                      type: 'linear',
                      display: true,
                      position: 'left',
                      title: { display: true, text: 'Revenue ($)' },
                    },
                    y1: {
                      type: 'linear',
                      display: true,
                      position: 'right',
                      title: { display: true, text: 'Sales Count' },
                      grid: { drawOnChartArea: false },
                    },
                  },
                }}
              />
            </div>
          </div>

          {/* Top Influencers */}
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Top Influencers by Revenue</h3>
            <div style={styles.chartContainer}>
              <Bar
                data={topInfluencersData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    y: { beginAtZero: true },
                  },
                }}
              />
            </div>
          </div>
        </div>

        {/* Top Influencers Table */}
        <div style={styles.tableCard}>
          <h3 style={styles.chartTitle}>Top Performing Influencers</h3>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.th}>Rank</th>
                <th style={styles.th}>Influencer</th>
                <th style={styles.th}>Referral Code</th>
                <th style={styles.th}>Sales Count</th>
                <th style={styles.th}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {summary?.top_influencers?.map((inf, idx) => (
                <tr key={idx} style={styles.tableRow}>
                  <td style={styles.td}>
                    <span style={styles.rankBadge}>{idx + 1}</span>
                  </td>
                  <td style={styles.td}>{inf.influencer_name}</td>
                  <td style={styles.td}>
                    <code style={styles.code}>{inf.referral_code}</code>
                  </td>
                  <td style={styles.td}>{inf.sales_count}</td>
                  <td style={styles.td}>${inf.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '20px',
  },
  statCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  statLabel: {
    fontSize: '14px',
    color: '#6b7280',
    margin: 0,
  },
  statValue: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1f2937',
    margin: '8px 0 0 0',
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '20px',
  },
  chartCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  chartTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: '20px',
  },
  chartContainer: {
    height: '300px',
  },
  tableCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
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
  rankBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    background: '#4f46e5',
    color: 'white',
    fontSize: '14px',
    fontWeight: '600',
  },
  code: {
    background: '#e5e7eb',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
  },
};