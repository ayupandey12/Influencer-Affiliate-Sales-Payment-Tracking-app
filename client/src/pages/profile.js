import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { influencerAPI } from '../utils/api';
import DashboardLayout from '../components/DashboardLayout';

export default function Profile() {
  const { user } = useAuth();
  const [influencer, setInfluencer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [formData, setFormData] = useState({
    commission_rate: '',
    bio: '',
    social_links: {
      instagram: '',
      twitter: '',
      youtube: '',
    },
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await influencerAPI.getAll();
      const myData = response.data.find(i => i.user_id === user?.id);
      if (myData) {
        setInfluencer(myData);
        setFormData({
          commission_rate: myData.commission_rate || '',
          bio: myData.bio || '',
          social_links: myData.social_links || { instagram: '', twitter: '', youtube: '' },
        });
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await influencerAPI.update(influencer.id, formData);
      alert('Profile updated successfully!');
      loadProfile();
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleRegenerateCode = async () => {
    if (confirm('Are you sure you want to regenerate your referral code?')) {
      try {
        const response = await influencerAPI.regenerateCode();
        alert(`New referral code: ${response.data.referral_code}`);
        loadProfile();
      } catch (error) {
        console.error('Failed to regenerate code:', error);
      }
    }
  };

  const copyReferralLink = () => {
    const link = `${window.location.origin}?ref=${influencer?.referral_code}`;
    navigator.clipboard.writeText(link);
    alert('Referral link copied to clipboard!');
  };

  if (loading) {
    return (
      <DashboardLayout title="My Profile">
        <div style={styles.loading}>
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile">
      <div style={styles.container}>
        {/* Profile Card */}
        <div style={styles.profileCard}>
          <div style={styles.avatar}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <h2 style={styles.name}>{user?.name}</h2>
          <p style={styles.email}>{user?.email}</p>
          <span style={styles.roleBadge}>{user?.role}</span>
        </div>

        {/* Referral Code Card */}
        <div style={styles.referralCard}>
          <h3 style={styles.cardTitle}>Your Referral Code</h3>
          <div style={styles.referralCode}>
            <code>{influencer?.referral_code}</code>
          </div>
          <p style={styles.referralLink}>
            {window.location.origin}?ref={influencer?.referral_code}
          </p>
          <div style={styles.referralActions}>
            <button onClick={copyReferralLink} style={styles.copyBtn}>
              Copy Link
            </button>
            <button onClick={handleRegenerateCode} style={styles.regenBtn}>
              Regenerate Code
            </button>
          </div>
        </div>

        {/* Stats Card */}
        <div style={styles.statsCard}>
          <h3 style={styles.cardTitle}>Performance Stats</h3>
          <div style={styles.statsGrid}>
            <div style={styles.statItem}>
              <p style={styles.statLabel}>Total Clicks</p>
              <h4 style={styles.statValue}>{influencer?.total_clicks || 0}</h4>
            </div>
            <div style={styles.statItem}>
              <p style={styles.statLabel}>Total Sales</p>
              <h4 style={styles.statValue}>{influencer?.total_sales || 0}</h4>
            </div>
            <div style={styles.statItem}>
              <p style={styles.statLabel}>Total Revenue</p>
              <h4 style={styles.statValue}>${influencer?.total_revenue || 0}</h4>
            </div>
            <div style={styles.statItem}>
              <p style={styles.statLabel}>Commission Rate</p>
              <h4 style={styles.statValue}>{influencer?.commission_rate || 0}%</h4>
            </div>
          </div>
        </div>

        {/* Edit Profile Form */}
        <div style={styles.formCard}>
          <h3 style={styles.cardTitle}>Edit Profile</h3>
          <form onSubmit={handleSubmit}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Commission Rate (%)</label>
              <input
                type="number"
                step="0.01"
                value={formData.commission_rate}
                onChange={(e) => setFormData({ ...formData, commission_rate: e.target.value })}
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Bio</label>
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                style={styles.textarea}
                rows={4}
                placeholder="Tell us about yourself..."
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Social Links</label>
              <div style={styles.socialInputs}>
                <input
                  type="text"
                  placeholder="Instagram"
                  value={formData.social_links.instagram}
                  onChange={(e) => setFormData({
                    ...formData,
                    social_links: { ...formData.social_links, instagram: e.target.value }
                  })}
                  style={styles.input}
                />
                <input
                  type="text"
                  placeholder="Twitter"
                  value={formData.social_links.twitter}
                  onChange={(e) => setFormData({
                    ...formData,
                    social_links: { ...formData.social_links, twitter: e.target.value }
                  })}
                  style={styles.input}
                />
                <input
                  type="text"
                  placeholder="YouTube"
                  value={formData.social_links.youtube}
                  onChange={(e) => setFormData({
                    ...formData,
                    social_links: { ...formData.social_links, youtube: e.target.value }
                  })}
                  style={styles.input}
                />
              </div>
            </div>

            <button type="submit" style={styles.submitBtn} disabled={updating}>
              {updating ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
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
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '20px',
  },
  profileCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
    textAlign: 'center',
    gridColumn: 'span 2',
  },
  avatar: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: '#4f46e5',
    color: 'white',
    fontSize: '32px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
  },
  name: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1f2937',
    margin: 0,
  },
  email: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '8px 0',
  },
  roleBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    background: '#e5e7eb',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#374151',
  },
  referralCard: {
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
  referralCode: {
    background: '#f9fafb',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '12px',
  },
  referralCode: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#4f46e5',
  },
  referralLink: {
    fontSize: '12px',
    color: '#6b7280',
    marginBottom: '16px',
    wordBreak: 'break-all',
  },
  referralActions: {
    display: 'flex',
    gap: '12px',
  },
  copyBtn: {
    flex: 1,
    padding: '10px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  regenBtn: {
    flex: 1,
    padding: '10px',
    background: '#e5e7eb',
    color: '#374151',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  statsCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
  },
  statItem: {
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
  formCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
    gridColumn: 'span 2',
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
  textarea: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '14px',
    resize: 'vertical',
  },
  socialInputs: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  submitBtn: {
    width: '100%',
    padding: '12px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
  },
};