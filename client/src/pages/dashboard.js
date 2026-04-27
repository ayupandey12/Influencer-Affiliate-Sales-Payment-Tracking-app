import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI, influencerAPI, salesAPI } from '../utils/api';
import DashboardLayout from '../components/DashboardLayout';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function Dashboard() {
  const { user, isAdmin, isInfluencer } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [influencerData, setInfluencerData] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      if (isAdmin) {
        const response = await analyticsAPI.getDashboard();
        setDashboardData(response.data);
      } else if (isInfluencer) {
        // Load influencer-specific data
        const influencers = await influencerAPI.getAll();
        const myData = influencers.data.find(i => i.user_id === user?.id);
        if (myData) {
          setInfluencerData(myData);
          const analytics = await influencerAPI.getAnalytics(myData.id);
          setDashboardData(analytics.data);
        }
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Dashboard">
        <div style={styles.loading}>
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </DashboardLayout>
    );
  }

  // Sales over time chart data
  const salesChartData = {
    labels: dashboardData?.sales_over_time?.map(s => s.date) || [],
    datasets: [
      {
        label: 'Revenue',
        data: dashboardData?.sales_over_time?.map(s => s.revenue) || [],
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  // Top influencers chart data
  const topInfluencersData = {
    labels: dashboardData?.revenue_by_influencer?.map(i => i.name) || [],
    datasets: [
      {
        label: 'Revenue',
        data: dashboardData?.revenue_by_influencer?.map(i => i.revenue) || [],
        backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
      },
    ],
  };

  // Payment status pie chart
  const paymentStatusData = {
    labels: dashboardData?.payment_status?.map(p => p.status) || [],
    datasets: [
      {
        data: dashboardData?.payment_status?.map(p => p.total) || [],
        backgroundColor: ['#fef3c7', '#dbeafe', '#d1fae5', '#fee2e2'],
      },
    ],
  };

  return (
    <DashboardLayout title="Dashboard">
      {/* Stats Cards */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>👥</div>
          <div style={styles.statContent}>
            <p style={styles.statLabel}>Total Influencers</p>
            <h3 style={styles.statValue}>{dashboardData?.total_stats?.total_influencers || 0}</h3>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIcon}>👆</div>
          <div style={styles.statContent}>
            <p style={styles.statLabel}>Total Clicks</p>
            <h3 style={styles.statValue}>{dashboardData?.total_stats?.total_clicks || 0}</h3>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIcon}>💰</div>
          <div style={styles.statContent}>
            <p style={styles.statLabel}>Total Revenue</p>
            <h3 style={styles.statValue}>${dashboardData?.total_stats?.total_revenue || 0}</h3>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIcon}>📈</div>
          <div style={styles.statContent}>
            <p style={styles.statLabel}>Conversion Rate</p>
            <h3 style={styles.statValue}>{dashboardData?.conversion_rate || 0}%</h3>
          </div>
        </div>
      </div>

      {/* Charts */}
      {isAdmin && (
        <div style={styles.chartsGrid}>
          {/* Sales Over Time */}
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Sales Over Time</h3>
            <div style={styles.chartContainer}>
              <Line
                data={salesChartData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' },
                  },
                  scales: {
                    y: { beginAtZero: true },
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
                }}
              />
            </div>
          </div>

          {/* Payment Status */}
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Payment Status</h3>
            <div style={styles.chartContainer}>
              <Pie
                data={paymentStatusData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'right' },
                  },
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Influencer View */}
      {isInfluencer && influencerData && (
        <div style={styles.influencerStats}>
          <h3 style={styles.sectionTitle}>My Performance</h3>
          <div style={styles.statsGrid}>
            <div style={styles.statCard}>
              <div style={styles.statIcon}>🔗</div>
              <div style={styles.statContent}>
                <p style={styles.statLabel}>Referral Code</p>
                <h3 style={styles.statValue}>{influencerData.referral_code}</h3>
              </div>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statIcon}>👆</div>
              <div style={styles.statContent}>
                <p style={styles.statLabel}>Total Clicks</p>
                <h3 style={styles.statValue}>{influencerData.total_clicks}</h3>
              </div>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statIcon}>💰</div>
              <div style={styles.statContent}>
                <p style={styles.statLabel}>Total Sales</p>
                <h3 style={styles.statValue}>{influencerData.total_sales}</h3>
              </div>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statIcon}>💵</div>
              <div style={styles.statContent}>
                <p style={styles.statLabel}>Total Revenue</p>
                <h3 style={styles.statValue}>${influencerData.total_revenue}</h3>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

const styles = {
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '400px',
    gap: '20px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '20px',
    marginBottom: '30px',
  },
  statCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  statIcon: {
    fontSize: '32px',
  },
  statContent: {
    flex: 1,
  },
  statLabel: {
    fontSize: '14px',
    color: '#6b7280',
    margin: 0,
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1f2937',
    margin: '4px 0 0 0',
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
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: '20px',
  },
  influencerStats: {
    marginTop: '30px',
  },
};