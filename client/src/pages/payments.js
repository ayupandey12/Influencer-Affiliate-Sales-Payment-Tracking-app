import { useState, useEffect } from 'react';
import { paymentAPI, influencerAPI } from '../utils/api';
import DashboardLayout from '../components/DashboardLayout';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [paymentsRes, summaryRes] = await Promise.all([
        paymentAPI.getAll(),
        paymentAPI.getSummary(),
      ]);
      setPayments(paymentsRes.data);
      setSummary(summaryRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await paymentAPI.approve(id);
      loadData();
    } catch (error) {
      console.error('Failed to approve payment:', error);
    }
  };

  const handleMarkPaid = async (id) => {
    const transactionId = prompt('Enter Transaction ID:');
    if (transactionId) {
      try {
        await paymentAPI.markPaid(id, { transaction_id: transactionId });
        loadData();
      } catch (error) {
        console.error('Failed to mark as paid:', error);
      }
    }
  };

  const handleReject = async (id) => {
    const notes = prompt('Enter rejection reason:');
    if (notes !== null) {
      try {
        await paymentAPI.reject(id, { notes });
        loadData();
      } catch (error) {
        console.error('Failed to reject payment:', error);
      }
    }
  };

  const handleExport = async () => {
    try {
      const response = await paymentAPI.export();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'payments.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Failed to export payments:', error);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: { background: '#fef3c7', color: '#92400e' },
      approved: { background: '#dbeafe', color: '#1e40af' },
      paid: { background: '#d1fae5', color: '#065f46' },
      rejected: { background: '#fee2e2', color: '#991b1b' },
    };
    return (
      <span style={{ ...styles.badge, ...styles[status] }}>
        {status}
      </span>
    );
  };

  const filteredPayments = filter === 'all' 
    ? payments 
    : payments.filter(p => p.status === filter);

  if (loading) {
    return (
      <DashboardLayout title="Payments">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Payments">
      <div style={styles.container}>
        {/* Summary Cards */}
        <div style={styles.summaryGrid}>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Pending</p>
            <h3 style={styles.summaryValue}>${summary?.pending || 0}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Approved</p>
            <h3 style={styles.summaryValue}>${summary?.approved || 0}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Paid</p>
            <h3 style={styles.summaryValue}>${summary?.paid || 0}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Total Payments</p>
            <h3 style={styles.summaryValue}>{summary?.total_payments || 0}</h3>
          </div>
        </div>

        {/* Actions Bar */}
        <div style={styles.actionsBar}>
          <div style={styles.filterGroup}>
            <button 
              onClick={() => setFilter('all')} 
              style={filter === 'all' ? styles.filterBtnActive : styles.filterBtn}
            >
              All
            </button>
            <button 
              onClick={() => setFilter('pending')} 
              style={filter === 'pending' ? styles.filterBtnActive : styles.filterBtn}
            >
              Pending
            </button>
            <button 
              onClick={() => setFilter('approved')} 
              style={filter === 'approved' ? styles.filterBtnActive : styles.filterBtn}
            >
              Approved
            </button>
            <button 
              onClick={() => setFilter('paid')} 
              style={filter === 'paid' ? styles.filterBtnActive : styles.filterBtn}
            >
              Paid
            </button>
          </div>
          <button onClick={handleExport} style={styles.exportBtn}>
            Export CSV
          </button>
        </div>

        {/* Payments Table */}
        <div style={styles.tableCard}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Influencer</th>
                <th style={styles.th}>Amount</th>
                <th style={styles.th}>Payment Method</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Transaction ID</th>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((payment) => (
                <tr key={payment.id} style={styles.tableRow}>
                  <td style={styles.td}>#{payment.id}</td>
                  <td style={styles.td}>{payment.influencer_name}</td>
                  <td style={styles.td}>${payment.amount}</td>
                  <td style={styles.td}>{payment.payment_method || '-'}</td>
                  <td style={styles.td}>{getStatusBadge(payment.status)}</td>
                  <td style={styles.td}>
                    <code style={styles.code}>{payment.transaction_id || '-'}</code>
                  </td>
                  <td style={styles.td}>
                    {new Date(payment.created_at).toLocaleDateString()}
                  </td>
                  <td style={styles.td}>
                    {payment.status === 'pending' && (
                      <div style={styles.actionGroup}>
                        <button
                          onClick={() => handleApprove(payment.id)}
                          style={styles.approveBtn}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(payment.id)}
                          style={styles.rejectBtn}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {payment.status === 'approved' && (
                      <button
                        onClick={() => handleMarkPaid(payment.id)}
                        style={styles.paidBtn}
                      >
                        Mark Paid
                      </button>
                    )}
                  </td>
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
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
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
  actionsBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterGroup: {
    display: 'flex',
    gap: '8px',
  },
  filterBtn: {
    padding: '8px 16px',
    background: 'white',
    border: '1px solid #e5e7eb',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  filterBtnActive: {
    padding: '8px 16px',
    background: '#4f46e5',
    color: 'white',
    border: '1px solid #4f46e5',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  exportBtn: {
    padding: '10px 20px',
    background: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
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
  actionGroup: {
    display: 'flex',
    gap: '8px',
  },
  approveBtn: {
    padding: '6px 12px',
    background: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  rejectBtn: {
    padding: '6px 12px',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  paidBtn: {
    padding: '6px 12px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
  },
};