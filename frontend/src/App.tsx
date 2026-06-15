import { useEffect, useMemo, useState } from 'react';
import { Activity, Bot, Box, Clock, DollarSign, Play, Save, Settings, ShieldCheck, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from './services/api';
import { StatCard } from './components/StatCard';
import { HistoryTable } from './components/HistoryTable';
import './styles/app.css';

type Dashboard = {
  settings: any;
  summary: any;
  priceHistory: any[];
  automationRuns: any[];
};

const defaultSettings = {
  inventoryThreshold: 50,
  maximumAllowedPrice: 150,
  reviewFrequency: 'DAILY',
  aiBehaviorPrompt: '',
  automationEnabled: true,
};

export default function App() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      setError('');
      const data = await api.dashboard();
      setDashboard(data);
      setSettings({
        inventoryThreshold: data.settings.inventoryThreshold,
        maximumAllowedPrice: data.settings.maximumAllowedPrice,
        reviewFrequency: data.settings.reviewFrequency,
        aiBehaviorPrompt: data.settings.aiBehaviorPrompt || '',
        automationEnabled: data.settings.automationEnabled,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const chartData = useMemo(() => {
    return (dashboard?.priceHistory || []).slice(0, 12).reverse().map((item) => ({
      name: item.productName.slice(0, 12),
      old: item.oldPrice,
      new: item.newPrice,
    }));
  }, [dashboard]);

  async function saveSettings() {
    try {
      setMessage(''); setError('');
      await api.saveSettings(settings);
      setMessage('Settings saved successfully. Scheduler was updated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  }

  async function runPricing() {
    try {
      setRunning(true); setMessage(''); setError('');
      const result = await api.runPricing();
      setMessage(`Pricing cycle completed: ${result.summary.updatedProducts} products updated, ${result.summary.skippedProducts} skipped.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pricing cycle failed');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">AI</div><div><h1>Dynamic Pricing</h1><p>Shopify Assistant</p></div></div>
        <nav>
          <a className="active"><Activity size={18}/> Dashboard</a>
          <a><Settings size={18}/> Settings</a>
          <a><Clock size={18}/> Automation</a>
          <a><ShieldCheck size={18}/> Validation Rules</a>
        </nav>
        <div className="sidebar-card"><Bot size={22}/><strong>Gemini Powered</strong><p>AI recommendations are validated before Shopify price updates.</p></div>
      </aside>

      <main>
        <header className="hero">
          <div>
            <span className="eyebrow">Professional Shopify Admin API Project</span>
            <h1>Shopify AI Dynamic Pricing Assistant</h1>
            <p>Automatically increases prices for low-stock products using merchant settings, Gemini AI, validation rules and scheduled automation.</p>
          </div>
          <button className="primary" onClick={runPricing} disabled={running}>{running ? 'Running...' : <><Play size={18}/> Run Pricing Now</>}</button>
        </header>

        {message && <div className="alert success">{message}</div>}
        {error && <div className="alert error">{error}</div>}
        {loading ? <div className="loading">Loading dashboard...</div> : null}

        <section className="stats-grid">
          <StatCard title="Total Updates" value={dashboard?.summary.totalPriceUpdates ?? 0} hint="Stored in database" icon={<TrendingUp/>}/>
          <StatCard title="Updated Last Cycle" value={dashboard?.summary.updatedLastCycle ?? 0} hint="Automatic Shopify updates" icon={<DollarSign/>}/>
          <StatCard title="Avg Price Increase" value={`$${Number(dashboard?.summary.averagePriceIncrease ?? 0).toFixed(2)}`} hint="Across history" icon={<Activity/>}/>
          <StatCard title="Scheduler" value={settings.reviewFrequency} hint={settings.automationEnabled ? 'Automation enabled' : 'Automation disabled'} icon={<Clock/>}/>
        </section>

        <section className="grid-two">
          <div className="panel">
            <div className="panel-header"><div><h2>Merchant Pricing Settings</h2><p>Rules that control when AI pricing starts and maximum price safety.</p></div></div>
            <div className="form-grid">
              <label>Inventory Threshold<input type="number" value={settings.inventoryThreshold} onChange={(e) => setSettings({ ...settings, inventoryThreshold: Number(e.target.value) })}/><span>Only products with inventory ≤ this value are processed.</span></label>
              <label>Maximum Allowed Price ($)<input type="number" step="0.01" value={settings.maximumAllowedPrice} onChange={(e) => setSettings({ ...settings, maximumAllowedPrice: Number(e.target.value) })}/><span>AI recommendation cannot go above this value.</span></label>
              <label>Review Frequency<select value={settings.reviewFrequency} onChange={(e) => setSettings({ ...settings, reviewFrequency: e.target.value })}><option value="HOURLY">Hourly</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option></select><span>Scheduler runs automatically on this frequency.</span></label>
              <label className="toggle-row"><input type="checkbox" checked={settings.automationEnabled} onChange={(e) => setSettings({ ...settings, automationEnabled: e.target.checked })}/><span>Enable scheduled automation</span></label>
              <label className="full">AI Behavior Prompt<textarea rows={5} value={settings.aiBehaviorPrompt} onChange={(e) => setSettings({ ...settings, aiBehaviorPrompt: e.target.value })} placeholder="Be aggressive for premium products and conservative for low-cost items."/><span>This instruction is included in Gemini prompt.</span></label>
            </div>
            <button className="secondary" onClick={saveSettings}><Save size={18}/> Save Settings</button>
          </div>

          <div className="panel">
            <div className="panel-header"><div><h2>Price Movement Monitor</h2><p>Read-only dashboard chart for recent AI decisions.</p></div></div>
            {chartData.length ? <ResponsiveContainer width="100%" height={310}><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Area type="monotone" dataKey="old" strokeWidth={2} fillOpacity={0.1}/><Area type="monotone" dataKey="new" strokeWidth={2} fillOpacity={0.2}/></AreaChart></ResponsiveContainer> : <div className="empty-chart"><Box size={42}/><p>No chart data yet. Run pricing cycle after connecting Shopify and Gemini.</p></div>}
          </div>
        </section>

        <section className="rules">
          <div><ShieldCheck/><h3>Rule 1</h3><p>Recommended price must not exceed maximum allowed price.</p></div>
          <div><ShieldCheck/><h3>Rule 2</h3><p>Recommended price must not be lower than current price.</p></div>
          <div><ShieldCheck/><h3>Rule 3</h3><p>Only products below or equal to inventory threshold are processed.</p></div>
          <div><ShieldCheck/><h3>Rule 4</h3><p>Invalid or malformed AI responses are ignored safely.</p></div>
        </section>

        <HistoryTable items={dashboard?.priceHistory || []}/>
      </main>
    </div>
  );
}
