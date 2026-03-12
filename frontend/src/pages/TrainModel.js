import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { budgetAPI, channelModelAPI } from '../utils/api';
import './TrainModel.css';

const TrainModel = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overall');
  const [channelStatus, setChannelStatus] = useState({});
  const [trainingChannels, setTrainingChannels] = useState(new Set());

  const channels = [
    { id: 'paid_search', name: 'Paid Search', icon: '🎯', color: '#00d4aa' },
    { id: 'social_media', name: 'Social Media', icon: '📱', color: '#00b8d9' },
    { id: 'email_marketing', name: 'Email Marketing', icon: '📧', color: '#7c3aed' },
    { id: 'display_ads', name: 'Display Ads', icon: '🖼️', color: '#f59e0b' },
    { id: 'content_seo', name: 'Content & SEO', icon: '📝', color: '#10b981' }
  ];

  // Fetch channel model status on mount
  useEffect(() => {
    fetchChannelStatus();
  }, []);

  const fetchChannelStatus = async () => {
    try {
      const response = await channelModelAPI.getAllChannelStatus();
      const trained = response.data.trained_channels || {};
      setChannelStatus(trained);
    } catch (err) {
      console.log('No trained models yet');
    }
  };

  const handleTrainOverallModel = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await budgetAPI.trainModel();
      setMessage('Overall model trained successfully!');
      setTimeout(() => {
        fetchChannelStatus();
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.error || 'Training failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTrainChannelModel = async (channelId) => {
    setTrainingChannels(prev => new Set(prev).add(channelId));
    setError('');
    setMessage('');

    try {
      const response = await channelModelAPI.trainChannel({ channel: channelId });
      setMessage(`${channels.find(c => c.id === channelId)?.name} model trained successfully!`);
      setTimeout(() => {
        fetchChannelStatus();
      }, 500);
    } catch (err) {
      setError(err.response?.data?.error || `Training failed for ${channelId}`);
    } finally {
      setTrainingChannels(prev => {
        const updated = new Set(prev);
        updated.delete(channelId);
        return updated;
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getChannelMetrics = (channelId) => {
    const data = channelStatus[channelId];
    if (!data) return null;
    return data;
  };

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
            { icon: '🤖', label: 'Train Model', active: true },
            { icon: '🎯', label: 'Recommendations', path: '/recommendations' },
            { icon: '📊', label: 'Analytics', path: '/analytics' },
            { icon: '📈', label: 'Campaigns', path: '/campaigns' },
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
            <h1>Train AI Models 🤖</h1>
            <p>Train overall budget allocation models or channel-specific models for precise optimization</p>
          </div>
        </header>

        <div className="train-container">
          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          {/* Tabs */}
          <div className="train-tabs">
            <button 
              className={`tab-btn ${activeTab === 'overall' ? 'active' : ''}`}
              onClick={() => setActiveTab('overall')}
            >
              Overall Model
            </button>
            <button 
              className={`tab-btn ${activeTab === 'channels' ? 'active' : ''}`}
              onClick={() => setActiveTab('channels')}
            >
              Channel-Specific Models
            </button>
          </div>

          {/* Overall Model Training */}
          {activeTab === 'overall' && (
            <div className="card">
              <h2>Overall Budget Allocation Model</h2>
              <p className="card-subtitle">Train a comprehensive model to optimize budget allocation across all channels</p>

              <div className="train-section">
                <button
                  className="btn-primary train-btn"
                  onClick={handleTrainOverallModel}
                  disabled={loading}
                >
                  {loading ? 'Training...' : 'Train Overall Model'}
                </button>
                <p className="small-text">This model learns from your historical data to predict optimal budget allocation</p>
              </div>
            </div>
          )}

          {/* Channel-Specific Model Training */}
          {activeTab === 'channels' && (
            <div className="channels-grid">
              {channels.map(channel => {
                const metrics = getChannelMetrics(channel.id);
                const isTraining = trainingChannels.has(channel.id);
                
                return (
                  <div key={channel.id} className="channel-card" style={{ borderLeftColor: channel.color }}>
                    <div className="channel-header">
                      <span className="channel-icon">{channel.icon}</span>
                      <h3>{channel.name}</h3>
                    </div>

                    {metrics ? (
                      <div className="channel-metrics">
                        <div className="metric">
                          <span className="metric-label">Model Type:</span>
                          <span className="metric-value">{metrics.model_type || 'N/A'}</span>
                        </div>
                        <div className="metric">
                          <span className="metric-label">R² Score:</span>
                          <span className="metric-value">
                            {metrics.metrics?.r2_score?.toFixed(4) || 'N/A'}
                          </span>
                        </div>
                        <div className="metric">
                          <span className="metric-label">Data Points:</span>
                          <span className="metric-value">{metrics.data_points || 0}</span>
                        </div>
                        <div className="metric">
                          <span className="metric-label">Trained:</span>
                          <span className="metric-value">
                            {new Date(metrics.training_date).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="status-badge trained">✓ Trained</div>
                      </div>
                    ) : (
                      <div className="channel-metrics">
                        <p className="no-model">No trained model yet</p>
                        <div className="status-badge untrained">○ Not Trained</div>
                      </div>
                    )}

                    <button
                      className="btn-secondary channel-train-btn"
                      onClick={() => handleTrainChannelModel(channel.id)}
                      disabled={isTraining || loading}
                    >
                      {isTraining ? 'Training...' : 'Train This Channel'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default TrainModel;