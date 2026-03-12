import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { budgetAPI } from '../utils/api';
import './Recommendations.css';

const Recommendations = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [totalBudget, setTotalBudget] = useState(400000);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRecommendations();
  }, [totalBudget]);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await budgetAPI.getRecommendations({
        total_budget: totalBudget,
        current_data: {}
      });
      setRecommendations(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to get recommendations');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getChannelColor = (key) => {
    const colors = {
      paid_search: '#00d4aa',
      social_media: '#00b8d9',
      email: '#7c3aed',
      display: '#f59e0b',
      content_seo: '#ec4899'
    };
    return colors[key] || '#666';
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
            { icon: '🤖', label: 'Train Model', path: '/train-model' },
            { icon: '🎯', label: 'Recommendations', active: true },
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
            <h1>AI Recommendations 🎯</h1>
            <p>Get AI-powered budget allocation recommendations</p>
          </div>
        </header>

        <div className="recommendations-container">
          <div className="card">
            <h2>Budget Configuration</h2>
            <div className="budget-input">
              <label htmlFor="total-budget">Total Marketing Budget ($)</label>
              <input
                id="total-budget"
                type="number"
                value={totalBudget}
                onChange={(e) => setTotalBudget(Number(e.target.value))}
                min="1000"
                step="1000"
                className="budget-input-field"
              />
              <button
                className="btn-secondary"
                onClick={fetchRecommendations}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Get Recommendations'}
              </button>
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          {recommendations && (
            <>
              <div className="card">
                <h2>Recommended Budget Allocation</h2>
                <p className="card-subtitle">AI-optimized distribution for maximum ROI</p>
                <div className="allocation-summary">
                  <div className="total-budget-display">
                    <span className="total-label">Total Budget:</span>
                    <span className="total-amount">${totalBudget.toLocaleString()}</span>
                  </div>
                  <div className="allocation-bar-track">
                    {Object.entries(recommendations.recommendations || {}).map(([key, data]) => (
                      <div
                        key={key}
                        style={{
                          width: `${data.percentage}%`,
                          background: getChannelColor(key),
                          borderRadius: '2px'
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div className="channels-breakdown">
                  {Object.entries(recommendations.recommendations || {})
                    .sort(([,a], [,b]) => b.percentage - a.percentage)
                    .map(([key, data]) => (
                      <div key={key} className="channel-breakdown">
                        <div className="channel-header">
                          <div className="channel-info">
                            <div
                              className="channel-dot"
                              style={{ background: getChannelColor(key) }}
                            />
                            <span className="channel-name">{data.name}</span>
                          </div>
                          <div className="channel-amount">${data.amount.toLocaleString()}</div>
                        </div>
                        <div className="channel-details">
                          <span className="channel-percentage">{data.percentage}%</span>
                          <div className="channel-bar">
                            <div
                              className="channel-bar-fill"
                              style={{
                                width: `${data.percentage}%`,
                                background: getChannelColor(key)
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="card">
                <h2>AI Insights & Rationale</h2>
                <div className="insights-list">
                  {Object.entries(recommendations.recommendations || {})
                    .sort(([,a], [,b]) => b.percentage - a.percentage)
                    .slice(0, 5)
                    .map(([key, data], i) => {
                      const insights = [
                        { icon: '🎯', text: `${data.name}: ${data.percentage}% allocation recommended for optimal performance`, tag: data.confidence === 'high' ? 'High Confidence' : 'Suggested' },
                        { icon: '💰', text: `Budget: $${data.amount.toLocaleString()} - Expected ROI: ${data.expected_roi || 'High'}`, tag: 'ROI Focus' },
                        { icon: '📊', text: `${data.name} shows strong correlation with revenue growth`, tag: 'Data Driven' },
                        { icon: '🚀', text: `Scale ${data.name} investment for ${data.growth_potential || 'maximum'} impact`, tag: 'Growth' },
                        { icon: '⚡', text: `${data.name} has proven efficiency in similar market conditions`, tag: 'Proven' },
                      ];
                      return (
                        <div key={i} className="insight-item">
                          <span className="insight-icon">{insights[i % insights.length].icon}</span>
                          <p>{insights[i % insights.length].text}</p>
                          <span className="insight-tag">{insights[i % insights.length].tag}</span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Recommendations;