import { useState, useEffect } from 'react';
import { analyticsAPI, influencerAPI } from '../utils/api';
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

export default function AIInsights() {
  const [prediction, setPrediction] = useState(null);
  const [fraudData, setFraudData] = useState(null);
  const [influencers, setInfluencers] = useState([]);
  const [selectedInfluencer, setSelectedInfluencer] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('prediction');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const infRes = await influencerAPI.getAll();
      setInfluencers(infRes.data);
      
      // Load prediction data
      const predRes = await analyticsAPI.getPrediction({ days: 7 });
      setPrediction(predRes.data);
      
      // Load fraud detection data
      const fraudRes = await analyticsAPI.getFraudDetection({ days: 7 });
      setFraudData(fraudRes.data);
    } catch (error) {
      console.error('Failed to load AI data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadInfluencerInsights = async (id) => {
    setSelectedInfluencer(id);
    try {
      const response = await analyticsAPI.getInsights(id);
      setInsights(response.data);
    } catch (error) {
      console.error('Failed to load insights:', error);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="AI Insights">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Prediction chart data
  const predictionChartData = {
    labels: prediction?.predictions?.map(p => `Day ${p.day}`) || [],
    datasets: [
      {
        label: 'Predicted Revenue',
        data: prediction?.predictions?.map(p => p.predicted_revenue) || [],
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.2)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  // Fraud detection chart data
  const fraudChartData = {
    labels: fraudData?.summary?.days_analyzed ? Array.from({length: parseInt(fraudData.summary.days_analyzed)}, (_, i) => `Day ${i+1}`) : [],
    datasets: [
      {
        label: 'Clicks',
        data: [],
        backgroundColor: '#4f46e5',
      },
      {
        label: 'Conversions',
        data: [],
        backgroundColor: '#10b981',
      },
    ],
  };

  return (
    <DashboardLayout title="AI Insights">
      <div style={styles.container}>
        {/* Tabs */}
        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('prediction')}
            style={activeTab === 'prediction' ? styles.tabActive : styles.tab}
          >
            🤖 Sales Prediction
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            style={activeTab === 'insights' ? styles.tabActive : styles.tab}
          >
            📊 Performance Insights
          </button>
          <button
            onClick={() => setActiveTab('fraud')}
            style={activeTab === 'fraud' ? styles.tabActive : styles.tab}
          >
            🔒 Fraud Detection
          </button>
        </div>

        {/* Sales Prediction Tab */}
        {activeTab === 'prediction' && (
          <div style={styles.tabContent}>
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>📈 Sales Prediction (Next 7 Days)</h3>
              <p style={styles.cardDescription}>
                AI-powered prediction based on historical sales data using linear regression
              </p>
              
              <div style={styles.statsGrid}>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Average Daily Revenue</p>
                  <h4 style={styles.statValue}>${prediction?.average_daily || 0}</h4>
                </div>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Trend</p>
                  <h4 style={{ ...styles.statValue, color: prediction?.trend === 'upward' ? '#10b981' : '#ef4444' }}>
                    {prediction?.trend || 'N/A'}
                  </h4>
                </div>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Growth Rate</p>
                  <h4 style={styles.statValue}>{prediction?.growth_rate || 0}%</h4>
                </div>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Confidence</p>
                  <h4 style={styles.statValue}>{prediction?.confidence || 'N/A'}</h4>
                </div>
              </div>

              <div style={styles.chartContainer}>
                <Line
                  data={predictionChartData}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: { position: 'top' },
                      title: { display: true, text: 'Predicted Revenue for Next 7 Days' },
                    },
                    scales: {
                      y: { beginAtZero: true },
                    },
                  }}
                />
              </div>

              <div style={styles.predictionList}>
                <h4 style={styles.subTitle}>Daily Predictions</h4>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      <th style={styles.th}>Day</th>
                      <th style={styles.th}>Predicted Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prediction?.predictions?.map((p, idx) => (
                      <tr key={idx} style={styles.tableRow}>
                        <td style={styles.td}>Day {p.day}</td>
                        <td style={styles.td}>${p.predicted_revenue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Performance Insights Tab */}
        {activeTab === 'insights' && (
          <div style={styles.tabContent}>
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>📊 Influencer Performance Insights</h3>
              <p style={styles.cardDescription}>
                AI-generated insights about influencer performance patterns
              </p>
              
              <div style={styles.formGroup}>
                <label style={styles.label}>Select Influencer</label>
                <select
                  value={selectedInfluencer || ''}
                  onChange={(e) => loadInfluencerInsights(e.target.value)}
                  style={styles.select}
                >
                  <option value="">Select an influencer</option>
                  {influencers.map((inf) => (
                    <option key={inf.id} value={inf.id}>
                      {inf.name} ({inf.referral_code})
                    </option>
                  ))}
                </select>
              </div>

              {insights && (
                <>
                  <div style={styles.insightsGrid}>
                    {insights.insights?.map((insight, idx) => (
                      <div key={idx} style={styles.insightCard}>
                        <div style={styles.insightIcon}>
                          {insight.type === 'best_day' && '📅'}
                          {insight.type === 'high_conversion' && '🚀'}
                          {insight.type === 'low_conversion' && '⚠️'}
                          {insight.type === 'opportunity' && '💡'}
                          {insight.type === 'peak_time' && '⏰'}
                        </div>
                        <p style={styles.insightMessage}>{insight.message}</p>
                      </div>
                    ))}
                  </div>

                  <div style={styles.statsGrid}>
                    <div style={styles.statBox}>
                      <p style={styles.statLabel}>Conversion Rate</p>
                      <h4 style={styles.statValue}>{insights.conversion_rate}%</h4>
                    </div>
                    <div style={styles.statBox}>
                      <p style={styles.statLabel}>Total Clicks</p>
                      <h4 style={styles.statValue}>{insights.influencer?.total_clicks || 0}</h4>
                    </div>
                    <div style={styles.statBox}>
                      <p style={styles.statLabel}>Total Sales</p>
                      <h4 style={styles.statValue}>{insights.influencer?.total_sales || 0}</h4>
                    </div>
                    <div style={styles.statBox}>
                      <p style={styles.statLabel}>Total Revenue</p>
                      <h4 style={styles.statValue}>${insights.influencer?.total_revenue || 0}</h4>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Fraud Detection Tab */}
        {activeTab === 'fraud' && (
          <div style={styles.tabContent}>
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>🔒 Fraud Detection</h3>
              <p style={styles.cardDescription}>
                AI-powered anomaly detection to identify suspicious click and conversion patterns
              </p>
              
              <div style={styles.riskScore}>
                <div style={styles.riskCircle}>
                  <span style={styles.riskValue}>{fraudData?.risk_score || 0}</span>
                  <span style={styles.riskLabel}>Risk Score</span>
                </div>
                <div style={styles.riskInfo}>
                  <h4 style={{ ...styles.riskLevel, color: 
                    fraudData?.risk_level === 'high' ? '#ef4444' : 
                    fraudData?.risk_level === 'medium' ? '#f59e0b' : '#10b981'
                  }}>
                    {fraudData?.risk_level?.toUpperCase() || 'LOW'} RISK
                  </h4>
                  <p>{fraudData?.summary?.total_clicks || 0} total clicks analyzed</p>
                  <p>{fraudData?.summary?.total_sales || 0} conversions detected</p>
                </div>
              </div>

              {fraudData?.suspicious_patterns?.length > 0 && (
                <div style={styles.alertSection}>
                  <h4 style={styles.alertTitle}>⚠️ Suspicious Patterns Detected</h4>
                  {fraudData.suspicious_patterns.map((pattern, idx) => (
                    <div key={idx} style={styles.alertCard}>
                      <p style={styles.alertMessage}>{pattern.message}</p>
                      <p style={styles.alertDate}>{pattern.date}</p>
                    </div>
                  ))}
                </div>
              )}

              {fraudData?.click_anomalies?.length > 0 && (
                <div style={styles.anomalySection}>
                  <h4 style={styles.subTitle}>Click Anomalies</h4>
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableHeader}>
                        <th style={styles.th}>Date</th>
                        <th style={styles.th}>Value</th>
                        <th style={styles.th}>Expected</th>
                        <th style={styles.th}>Anomaly Score</th>
                        <th style={styles.th}>Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fraudData.click_anomalies.map((anomaly, idx) => (
                        <tr key={idx} style={styles.tableRow}>
                          <td style={styles.td}>{anomaly.date}</td>
                          <td style={styles.td}>{anomaly.value}</td>
                          <td style={styles.td}>${anomaly.expected}</td>
                          <td style={styles.td}>{anomaly.anomaly_score}</td>
                          <td style={styles.td}>
                            <span style={anomaly.type === 'spike' ? styles.spikeBadge : styles.dropBadge}>
                              {anomaly.type}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {fraudData?.repeated_ips?.length > 0 && (
                <div style={styles.ipSection}>
                  <h4 style={styles.subTitle}>Repeated IP Addresses</h4>
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableHeader}>
                        <th style={styles.th}>IP Address</th>
                        <th style={styles.th}>Click Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fraudData.repeated_ips.map((ip, idx) => (
                        <tr key={idx} style={styles.tableRow}>
                          <td style={styles.td}>
                            <code style={styles.code}>{ip.ip_address}</code>
                          </td>
                          <td style={styles.td}>{ip.click_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(!fraudData?.suspicious_patterns?.length && !fraudData?.click_anomalies?.length) && (
                <div style={styles.noIssues}>
                  <p>✅ No suspicious patterns detected. Your traffic looks healthy!</p>
                </div>
              )}
            </div>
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
  tabs: {
    display: 'flex',
    gap: '10px',
    background: 'white',
    padding: '10px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  tab: {
    flex: 1,
    padding: '12px 20px',
    background: 'transparent',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    color: '#6b7280',
  },
  tabActive: {
    flex: 1,
    padding: '12px 20px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
  },
  tabContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  cardTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: '8px',
  },
  cardDescription: {
    fontSize: '14px',
    color: '#6b7280',
    marginBottom: '20px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '20px',
    marginBottom: '20px',
  },
  statBox: {
    background: '#f9fafb',
    padding: '16px',
    borderRadius: '8px',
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
    margin: '8px 0 0 0',
  },
  chartContainer: {
    height: '300px',
    marginBottom: '20px',
  },
  subTitle: {
    fontSize: '16px',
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
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '8px',
  },
  select: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '14px',
  },
  insightsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
    marginBottom: '20px',
  },
  insightCard: {
    background: '#f9fafb',
    padding: '16px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
  },
  insightIcon: {
    fontSize: '24px',
  },
  insightMessage: {
    fontSize: '14px',
    color: '#1f2937',
    margin: 0,
  },
  riskScore: {
    display: 'flex',
    alignItems: 'center',
    gap: '30px',
    marginBottom: '20px',
    padding: '20px',
    background: '#f9fafb',
    borderRadius: '12px',
  },
  riskCircle: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    background: '#4f46e5',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riskValue: {
    fontSize: '32px',
    fontWeight: '700',
    color: 'white',
  },
  riskLabel: {
    fontSize: '10px',
    color: 'white',
  },
  riskInfo: {
    flex: 1,
  },
  riskLevel: {
    fontSize: '24px',
    fontWeight: '700',
    margin: 0,
  },
  alertSection: {
    marginBottom: '20px',
  },
  alertTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: '12px',
  },
  alertCard: {
    background: '#fee2e2',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '8px',
  },
  alertMessage: {
    fontSize: '14px',
    color: '#991b1b',
    margin: 0,
  },
  alertDate: {
    fontSize: '12px',
    color: '#7f1d1d',
    margin: '4px 0 0 0',
  },
  anomalySection: {
    marginBottom: '20px',
  },
  ipSection: {
    marginBottom: '20px',
  },
  spikeBadge: {
    background: '#fee2e2',
    color: '#991b1b',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '12px',
  },
  dropBadge: {
    background: '#dbeafe',
    color: '#1e40af',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '12px',
  },
  noIssues: {
    padding: '20px',
    background: '#d1fae5',
    borderRadius: '8px',
    textAlign: 'center',
  },
  predictionList: {
    marginTop: '20px',
  },
};