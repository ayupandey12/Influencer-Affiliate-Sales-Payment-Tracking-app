import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { paymentAPI, influencerAPI } from '../utils/api';
import DashboardLayout from '../components/DashboardLayout';

export default function MyPayments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    payment_method: 'bank_transfer',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Get influencer data
      const infRes = await influencerAPI.getAll();
      const myData = infRes.data.find(i => i.user_id === user?.id);

      if (myData) {
        // Get pending payments
        const pendingRes = await paymentAPI.getPending(myData.id);
        setPending(pendingRes.data);

        // Get payment history
        const paymentsRes = await paymentAPI.getAll({ influencer_id: myData.id });
        setPayments(paymentsRes.data);
      }
    } catch (error) {
      console.error('Failed to load payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await paymentAPI.create({
        amount: formData.amount,
        payment_method: formData.payment_method,
      });
      setShowModal(false);
      setFormData({ amount: '', payment_method: 'bank_transfer' });
      loadData();
      alert('Payment request submitted successfully!');
    } catch (error) {
      console.error('Failed to create payment request:', error);
      alert(error.response?.data?.error || 'Failed to create payment request');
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

  if (loading) {
    return (
      <DashboardLayout title="My Payments">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Payments">
      <div style={styles.container}>
        {/* Summary Cards */}
        <div style={styles.summaryGrid}>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Pending Commission</p>
            <h3 style={styles.summaryValue}>${pending?.pending_commission || 0}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Paid Amount</p>
            <h3 style={styles.summaryValue}>${pending?.paid_amount || 0}</h3>
          </div>
          <div style={styles.summaryCard}>
            <p style={styles.summaryLabel}>Available to Withdraw</p>
            <h3 style={styles.summaryValue}>${pending?.available_to_pay || 0}</h3>
          </div>
        </div>

        {/* Request Payment Button */}
        <div style={styles.actionBar}>
          <button onClick={() => setShowModal(true)} style={styles.requestBtn}>
            Request Payment
          </button>
        </div>

        {/* Payments Table */}
        <div style={styles.tableCard}>
          <h3 style={styles.cardTitle}>Payment History</h3>
          {payments.length > 0 ? (
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={styles.th}>ID</th>
                  <th style={styles.th}>Amount</th>
                  <th style={styles.th}>Payment Method</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Transaction ID</th>
                  <th style={styles.th}>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} style={styles.tableRow}>
                    <td style={styles.td}>#{payment.id}</td>
                    <td style={styles.td}>${payment.amount}</td>
                    <td style={styles.td}>{payment.payment_method || '-'}</td>
                    <td style={styles.td}>{getStatusBadge(payment.status)}</td>
                    <td style={styles.td}>
                      <code style={styles.code}>{payment.transaction_id || '-'}</code>
                    </td>
                    <td style={styles.td}>
                      {new Date(payment.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={styles.emptyState}>
              <p>No payment requests yet.</p>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div style={styles.modalOverlay}>
            <div style={styles.modal}>
              <h3 style={styles.modalTitle}>Request Payment</h3>
              <p style={styles.modalSubtitle}>
                Available to withdraw: ${pending?.available_to_pay || 0}
              </p>
              <form onSubmit={handleSubmit}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    max={pending?.available_to_pay}
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Payment Method</label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    style={styles.input}
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="paypal">PayPal</option>
                    <option value="upi">UPI</option>
                  </select>
                </div>

                <div style={styles.modalActions}>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    style={styles.cancelBtn}
                  >
                    Cancel
                  </button>
                  <button type="submit" style={styles.submitBtn}>
                    Submit Request
                  </button>
                </div>
              </form>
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
  actionBar: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  requestBtn: {
    padding: '12px 24px',
    background: '#4f46e5',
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
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    width: '100%',
    maxWidth: '400px',
  },
  modalTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: '8px',
  },
  modalSubtitle: {
    fontSize: '14px',
    color: '#6b7280',
    marginBottom: '20px',
  },
  formGroup: {
    marginBottom: '16px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '14px',
  },
  modalActions: {
    display: 'flex',
    gap: '12px',
    marginTop: '20px',
  },
  cancelBtn: {
    flex: 1,
    padding: '12px',
    background: '#e5e7eb',
    color: '#374151',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  submitBtn: {
    flex: 1,
    padding: '12px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
};