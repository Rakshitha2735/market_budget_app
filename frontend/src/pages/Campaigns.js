import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { budgetAPI } from '../utils/api';
import './Campaigns.css';

const Campaigns = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    budget: '',
    channels: [],
    start_date: '',
    end_date: ''
  });

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const response = await budgetAPI.getCampaigns();
      setCampaigns(response.data.campaigns || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.budget || formData.channels.length === 0) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      await budgetAPI.saveCampaign({
        ...formData,
        budget: Number(formData.budget),
        channels: formData.channels
      });

      setFormData({
        name: '',
        budget: '',
        channels: [],
        start_date: '',
        end_date: ''
      });
      setShowCreateForm(false);
      fetchCampaigns();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create campaign');
    }
  };

  const handleChannelChange = (channel) => {
    setFormData(prev => ({
      ...prev,
      channels: prev.channels.includes(channel)
        ? prev.channels.filter(c => c !== channel)
        : [...prev.channels, channel]
    }));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#00d4aa';
      case 'completed': return '#7c3aed';
      case 'paused': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const availableChannels = [
    'paid_search',
    'social_media',
    'email',
    'display',
    'content_seo'
  ];

  if (loading) {
    return (
      <div className="dashboard-root">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon-sm">
              <svg viewBox="0 0 40 40" fill="none">
                <rect x="4"  y="20" width="8" height="16" rx="2" fill="#00d4aa"/>
                <rect x="16" y="12" width="8" height="24" rx="2" fill="#00b8d9"/>
                <rect x="28" y="4"  width="8" height="32" rx="2" fill="#7c3aed"/>
              </svg>
            </div>
            <span>BudgetAI</span>
          </div>
        </aside>
        <main className="dashboard-main">
          <div className="loading">Loading campaigns...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-root">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon-sm">
            <svg viewBox="0 0 40 40" fill="none">
              <rect x="4"  y="20" width="8" height="16" rx="2" fill="#00d4aa"/>
              <rect x="16" y="12" width="8" height="24" rx="2" fill="#00b8d9"/>
              <rect x="28" y="4"  width="8" height="32" rx="2" fill="#7c3aed"/>
            </svg>
          </div>
          <span>BudgetAI</span>
        </div>
        <nav className="sidebar-nav">
          {[
            { icon: '⬛', label: 'Dashboard', path: '/dashboard' },
            { icon: '📤', label: 'Upload Data', path: '/upload-data' },
            { icon: '🤖', label: 'Train Model', path: '/train-model' },
            { icon: '🎯', label: 'Recommendations', path: '/recommendations' },
            { icon: '📊', label: 'Analytics', path: '/analytics' },
            { icon: '📈', label: 'Campaigns', active: true },
          ].map(item => (
            <div
              key={item.label}
              className={`nav-item ${item.active ? 'active' : ''}`}
              onClick={() => item.path && navigate(item.path)}
              style={{ cursor: item.path ? 'pointer' : 'default' }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="user-avatar">{user?.full_name?.[0]?.toUpperCase() || 'U'}</div>
          <div className="user-info">
            <span className="user-name">{user?.full_name}</span>
            <span className="user-role">{user?.company || 'Marketing Team'}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Sign out">
            <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
              <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"/>
            </svg>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Campaign Management 📈</h1>
            <p>Create and manage your marketing campaigns</p>
          </div>
          <button
            className="btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            + New Campaign
          </button>
        </header>

        {error && <div className="error-message">{error}</div>}

        {showCreateForm && (
          <div className="card">
            <h2>Create New Campaign</h2>
            <form onSubmit={handleCreateCampaign} className="campaign-form">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Campaign Name *</label>
                  <input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="budget">Budget ($) *</label>
                  <input
                    id="budget"
                    type="number"
                    value={formData.budget}
                    onChange={(e) => setFormData(prev => ({ ...prev, budget: e.target.value }))}
                    min="0"
                    step="100"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Marketing Channels *</label>
                <div className="channels-selection">
                  {availableChannels.map(channel => (
                    <label key={channel} className="channel-checkbox">
                      <input
                        type="checkbox"
                        checked={formData.channels.includes(channel)}
                        onChange={() => handleChannelChange(channel)}
                      />
                      <span className="checkmark"></span>
                      {channel.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="start_date">Start Date</label>
                  <input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="end_date">End Date</label>
                  <input
                    id="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="campaigns-list">
          <h2>Your Campaigns</h2>
          {campaigns.length === 0 ? (
            <div className="no-campaigns">
              <p>No campaigns created yet. Click "New Campaign" to get started.</p>
            </div>
          ) : (
            <div className="campaigns-grid">
              {campaigns.map(campaign => (
                <div key={campaign.id} className="campaign-card">
                  <div className="campaign-header">
                    <h3>{campaign.name}</h3>
                    <span
                      className="status-badge"
                      style={{ background: getStatusColor(campaign.status) }}
                    >
                      {campaign.status}
                    </span>
                  </div>
                  <div className="campaign-details">
                    <div className="detail-item">
                      <span className="detail-label">Budget:</span>
                      <span className="detail-value">${campaign.budget.toLocaleString()}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Channels:</span>
                      <span className="detail-value">
                        {campaign.channels.join(', ').replace(/_/g, ' ')}
                      </span>
                    </div>
                    {campaign.start_date && (
                      <div className="detail-item">
                        <span className="detail-label">Start:</span>
                        <span className="detail-value">
                          {new Date(campaign.start_date).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {campaign.end_date && (
                      <div className="detail-item">
                        <span className="detail-label">End:</span>
                        <span className="detail-value">
                          {new Date(campaign.end_date).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Campaigns;