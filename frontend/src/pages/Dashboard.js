import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { budgetAPI } from '../utils/api';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [analyticsRes, recommendationsRes] = await Promise.all([
        budgetAPI.getAnalytics(),
        budgetAPI.getRecommendations({ total_budget: 400000, current_data: {} })
      ]);

      setAnalytics(analyticsRes.data);
      setRecommendations(recommendationsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Use default data if API fails
      setAnalytics({
        total_budget: 400000,
        total_spend: 287000,
        avg_roi: 216,
        active_campaigns: 14
      });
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

  // Default channels data - will be replaced with API data
  const channels = recommendations?.recommendations ? 
    Object.entries(recommendations.recommendations).map(([key, data]) => ({
      name: data.name,
      allocation: data.percentage,
      budget: `$${data.amount.toLocaleString()}`,
      roi: '+200%', // This would come from analytics
      color: getChannelColor(key)
    })) : [
    { name: 'Paid Search',     allocation: 32, budget: '$128K', roi: '+210%', color: '#00d4aa' },
    { name: 'Social Media',    allocation: 24, budget: '$96K',  roi: '+185%', color: '#00b8d9' },
    { name: 'Email Marketing', allocation: 18, budget: '$72K',  roi: '+320%', color: '#7c3aed' },
    { name: 'Display Ads',     allocation: 14, budget: '$56K',  roi: '+95%',  color: '#f59e0b' },
    { name: 'Content/SEO',     allocation: 12, budget: '$48K',  roi: '+270%', color: '#ec4899' },
  ];

  const metrics = analytics ? [
    { label: 'Total Budget',      value: `$${analytics.total_budget?.toLocaleString() || '400K'}`,  change: '+12%', up: true },
    { label: 'Total Spend',       value: `$${analytics.total_spend?.toLocaleString() || '287K'}`,  change: '71.8%', up: true },
    { label: 'Avg. ROI',          value: `${analytics.avg_roi?.toFixed(0) || '216'}%`,  change: '+24%', up: true },
    { label: 'Active Campaigns',  value: analytics.active_campaigns?.toString() || '14',     change: '+3',   up: true },
  ] : [
    { label: 'Total Budget',      value: '$400K',  change: '+12%', up: true },
    { label: 'Total Spend',       value: '$287K',  change: '71.8%', up: true },
    { label: 'Avg. ROI',          value: '+216%',  change: '+24%', up: true },
    { label: 'Active Campaigns',  value: '14',     change: '+3',   up: true },
  ];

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
            { icon: '⬛', label: 'Dashboard', active: true },
            { icon: '�', label: 'Upload Data', path: '/upload-data' },
            { icon: '🤖', label: 'Train Model', path: '/train-model' },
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
            <h1>Welcome back, {user?.full_name?.split(' ')[0]}! 👋</h1>
            <p>Here's your marketing budget overview for Q1 2026</p>
          </div>
          <button className="btn-primary">+ New Campaign</button>
        </header>

        <div className="metrics-grid">
          {[
            { label: 'Total Budget',      value: '$400K',  change: '+12%', up: true },
            { label: 'Total Spend',       value: '$287K',  change: '71.8%', up: true },
            { label: 'Avg. ROI',          value: '+216%',  change: '+24%', up: true },
            { label: 'Active Campaigns',  value: '14',     change: '+3',   up: true },
          ].map(m => (
            <div key={m.label} className="metric-card">
              <span className="metric-label">{m.label}</span>
              <span className="metric-value">{m.value}</span>
              <span className={`metric-change ${m.up ? 'up' : 'down'}`}>
                {m.up ? '↑' : '↓'} {m.change}
              </span>
            </div>
          ))}
        </div>

        <div className="dashboard-grid">
          <div className="card">
            <h2>Budget Allocation</h2>
            <p className="card-subtitle">AI-optimized channel distribution</p>
            <div className="allocation-bar-track">
              {channels.map(c => (
                <div key={c.name} style={{ width: `${c.allocation}%`, background: c.color, borderRadius: '2px' }} />
              ))}
            </div>
            <div className="channels-list">
              {channels.map(c => (
                <div key={c.name} className="channel-row">
                  <div className="channel-dot" style={{ background: c.color }} />
                  <span className="channel-name">{c.name}</span>
                  <span className="channel-budget">{c.budget}</span>
                  <div className="channel-bar-wrap">
                    <div className="channel-bar" style={{ width: `${c.allocation}%`, background: c.color }} />
                  </div>
                  <span className="channel-roi" style={{ color: c.color }}>{c.roi}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="ai-badge">✦ AI Insights</div>
            <h2>Optimization Recommendations</h2>
            <div className="insights-list">
              {recommendations?.recommendations ? 
                Object.entries(recommendations.recommendations)
                  .sort(([,a], [,b]) => b.percentage - a.percentage)
                  .slice(0, 3)
                  .map(([key, data], i) => {
                    const insights = [
                      { icon: '🎯', text: `${data.name}: ${data.percentage}% allocation recommended`, tag: data.confidence === 'high' ? 'AI Optimized' : 'Suggested' },
                      { icon: '💰', text: `Budget: $${data.amount.toLocaleString()} for ${data.name}`, tag: 'Allocation' },
                      { icon: '📊', text: `${data.name} shows strong performance potential`, tag: 'Analysis' },
                    ];
                    return (
                      <div key={i} className="insight-item">
                        <span className="insight-icon">{insights[i % insights.length].icon}</span>
                        <p>{insights[i % insights.length].text}</p>
                        <span className="insight-tag">{insights[i % insights.length].tag}</span>
                      </div>
                    );
                  }) : [
                { icon: '🎯', text: 'Increase Email budget by 8% — highest ROI channel this quarter', tag: 'High Impact' },
                { icon: '📉', text: 'Display Ads underperforming vs benchmark; consider reallocation', tag: 'Review' },
                { icon: '🚀', text: 'Paid Search trending +40% above last month — scale spend now', tag: 'Opportunity' },
              ].map((ins, i) => (
                <div key={i} className="insight-item">
                  <span className="insight-icon">{ins.icon}</span>
                  <p>{ins.text}</p>
                  <span className="insight-tag">{ins.tag}</span>
                </div>
              ))}
            </div>
            <button className="btn-outline" onClick={fetchDashboardData}>
              {loading ? 'Loading...' : 'Refresh Analysis →'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;