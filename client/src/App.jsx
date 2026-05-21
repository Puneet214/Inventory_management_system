import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Boxes,
  Truck,
  FileSpreadsheet,
  Terminal,
  Activity,
  Play,
  Pause,
  AlertTriangle,
  Plus,
  Trash2,
  Edit,
  DollarSign,
  TrendingUp,
  Package,
  Layers,
  Sparkles,
  Zap,
  Globe,
  Settings,
  RefreshCw,
  Clock
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data States
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [logs, setLogs] = useState([]);
  
  // Simulation State
  const [simSpeed, setSimSpeed] = useState(0);
  const [simDay, setSimDay] = useState(1);
  const [simStats, setSimStats] = useState({
    totalSales: 0,
    totalRevenue: 0.0,
    totalOrdersPlaced: 0,
    totalOrdersReceived: 0,
    stockoutsTriggered: 0,
    cashBalance: 50000.00
  });
  const [disruptedSuppliers, setDisruptedSuppliers] = useState([]);
  const [activeDemandSpikes, setActiveDemandSpikes] = useState({});

  // Loading & Action Modals
  const [isResetting, setIsResetting] = useState(false);
  const [selectedItemSpecs, setSelectedItemSpecs] = useState(null);
  
  // Create / Edit Modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    sku: '', name: '', description: '', category: 'Electronics',
    purchasePrice: '', sellingPrice: '', currentStock: '', minStockLevel: '', maxStockLevel: '',
    supplierId: '', specifications: {}, hazardousMaterial: false, originCountry: 'Taiwan'
  });
  const [specKey, setSpecKey] = useState('');
  const [specVal, setSpecVal] = useState('');

  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierForm, setSupplierForm] = useState({
    code: '', name: '', contactName: '', email: '', phone: '', address: '', status: 'Active', rating: '5.0'
  });

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [manualOrderItems, setManualOrderItems] = useState([]);
  const [orderSupplierId, setOrderSupplierId] = useState('');

  // 1. Initial Data Fetching
  const fetchData = async () => {
    try {
      const resItems = await fetch(`${API_BASE}/items`);
      const dataItems = await resItems.json();
      setItems(dataItems);

      const resSuppliers = await fetch(`${API_BASE}/suppliers`);
      const dataSuppliers = await resSuppliers.json();
      setSuppliers(dataSuppliers);

      const resOrders = await fetch(`${API_BASE}/orders`);
      const dataOrders = await resOrders.json();
      setOrders(dataOrders);

      const resTransactions = await fetch(`${API_BASE}/transactions`);
      const dataTransactions = await resTransactions.json();
      setTransactions(dataTransactions);

      const resLogs = await fetch(`${API_BASE}/logs`);
      const dataLogs = await resLogs.json();
      setLogs(dataLogs);

      const resSim = await fetch(`${API_BASE}/simulation/status`);
      const dataSim = await resSim.json();
      setSimSpeed(dataSim.speed);
      setSimDay(dataSim.currentDay);
      setSimStats(dataSim.stats);
      setDisruptedSuppliers(dataSim.activeDisruptions);
      setActiveDemandSpikes(dataSim.activeDemandSpikes);
    } catch (e) {
      console.warn('API Fetch error (Server may not be running yet):', e.message);
    }
  };

  useEffect(() => {
    fetchData();
    // Live Polling every 2 seconds to support active ERP visual updates
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  // --- API Handlers ---

  // Simulation Controls
  const handleSimStart = async () => {
    await fetch(`${API_BASE}/simulation/start`, { method: 'POST' });
    fetchData();
  };

  const handleSimStop = async () => {
    await fetch(`${API_BASE}/simulation/stop`, { method: 'POST' });
    fetchData();
  };

  const handleSimSpeed = async (speed) => {
    await fetch(`${API_BASE}/simulation/speed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ speed })
    });
    fetchData();
  };

  const handleTriggerSpike = async (category) => {
    await fetch(`${API_BASE}/simulation/spike`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category })
    });
    fetchData();
  };

  const handleToggleDisruption = async (supplierId) => {
    await fetch(`${API_BASE}/simulation/disrupt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierId })
    });
    fetchData();
  };

  const handleResetSystem = async () => {
    if (!confirm('Are you sure you want to completely RESET the ERP system? This will clear all transactions, orders, restore starting stocks, and re-seed the databases.')) return;
    setIsResetting(true);
    try {
      await fetch(`${API_BASE}/simulation/reset`, { method: 'POST' });
      fetchData();
      setActiveTab('dashboard');
    } catch (e) {
      alert('Reset failed: ' + e.message);
    } finally {
      setIsResetting(false);
    }
  };

  // Items CRUD Handlers
  const handleOpenItemCreate = () => {
    setEditingItem(null);
    setItemForm({
      sku: 'SKU-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      name: '', description: '', category: 'Electronics',
      purchasePrice: '50.00', sellingPrice: '120.00',
      currentStock: '30', minStockLevel: '10', maxStockLevel: '100',
      supplierId: suppliers[0]?.id || '',
      specifications: {}, hazardousMaterial: false, originCountry: 'USA'
    });
    setSpecKey('');
    setSpecVal('');
    setShowItemModal(true);
  };

  const handleOpenItemEdit = (item) => {
    setEditingItem(item);
    setItemForm({
      sku: item.sku, name: item.name, description: item.description || '', category: item.category,
      purchasePrice: item.purchasePrice, sellingPrice: item.sellingPrice,
      currentStock: item.currentStock, minStockLevel: item.minStockLevel, maxStockLevel: item.maxStockLevel,
      supplierId: item.supplierId || '',
      specifications: item.specifications || {},
      hazardousMaterial: item.hazardousMaterial || false,
      originCountry: item.originCountry || 'USA'
    });
    setSpecKey('');
    setSpecVal('');
    setShowItemModal(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const url = editingItem ? `${API_BASE}/items/${editingItem.id}` : `${API_BASE}/items`;
    const method = editingItem ? 'PUT' : 'POST';

    const payload = {
      ...itemForm,
      purchasePrice: parseFloat(itemForm.purchasePrice),
      sellingPrice: parseFloat(itemForm.sellingPrice),
      currentStock: parseInt(itemForm.currentStock),
      minStockLevel: parseInt(itemForm.minStockLevel),
      maxStockLevel: parseInt(itemForm.maxStockLevel)
    };

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    setShowItemModal(false);
    fetchData();
  };

  const handleDeleteItem = async (id) => {
    if (!confirm('Are you sure you want to delete this catalog item? This will also remove NoSQL specs and ledger transactions.')) return;
    await fetch(`${API_BASE}/items/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const handleAddSpec = () => {
    if (!specKey || !specVal) return;
    setItemForm({
      ...itemForm,
      specifications: {
        ...itemForm.specifications,
        [specKey]: specVal
      }
    });
    setSpecKey('');
    setSpecVal('');
  };

  const handleRemoveSpec = (keyToDelete) => {
    const updated = { ...itemForm.specifications };
    delete updated[keyToDelete];
    setItemForm({ ...itemForm, specifications: updated });
  };

  // Suppliers CRUD
  const handleOpenSupplierCreate = () => {
    setEditingSupplier(null);
    setSupplierForm({
      code: 'SUP-' + Math.floor(Math.random() * 900 + 100),
      name: '', contactName: '', email: '', phone: '', address: '', status: 'Active', rating: '5.0'
    });
    setShowSupplierModal(true);
  };

  const handleOpenSupplierEdit = (sup) => {
    setEditingSupplier(sup);
    setSupplierForm({
      code: sup.code, name: sup.name, contactName: sup.contactName || '',
      email: sup.email || '', phone: sup.phone || '', address: sup.address || '',
      status: sup.status, rating: sup.rating
    });
    setShowSupplierModal(true);
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    const url = editingSupplier ? `${API_BASE}/suppliers/${editingSupplier.id}` : `${API_BASE}/suppliers`;
    const method = editingSupplier ? 'PUT' : 'POST';

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(supplierForm)
    });

    setShowSupplierModal(false);
    fetchData();
  };

  const handleDeleteSupplier = async (id) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return;
    await fetch(`${API_BASE}/suppliers/${id}`, { method: 'DELETE' });
    fetchData();
  };

  // Purchase Order Lifecycles
  const handleOpenOrderCreate = () => {
    setOrderSupplierId(suppliers[0]?.id || '');
    setManualOrderItems([]);
    setShowOrderModal(true);
  };

  const handleAddOrderItemRow = (itemId) => {
    if (!itemId) return;
    if (manualOrderItems.some(i => i.itemId === itemId)) return;
    setManualOrderItems([...manualOrderItems, { itemId, quantity: 10 }]);
  };

  const handleRemoveOrderItemRow = (idx) => {
    setManualOrderItems(manualOrderItems.filter((_, i) => i !== idx));
  };

  const handleManualOrderQtyChange = (idx, qty) => {
    const updated = [...manualOrderItems];
    updated[idx].quantity = parseInt(qty) || 1;
    setManualOrderItems(updated);
  };

  const handleSaveOrder = async (e) => {
    e.preventDefault();
    if (manualOrderItems.length === 0) {
      alert('Please add at least one item to the order.');
      return;
    }

    await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierId: orderSupplierId,
        items: manualOrderItems
      })
    });

    setShowOrderModal(false);
    fetchData();
  };

  const handleApproveOrder = async (id) => {
    await fetch(`${API_BASE}/orders/${id}/approve`, { method: 'PUT' });
    fetchData();
  };

  const handleSendOrder = async (id) => {
    await fetch(`${API_BASE}/orders/${id}/send`, { method: 'PUT' });
    fetchData();
  };

  const handleReceiveOrder = async (id) => {
    await fetch(`${API_BASE}/orders/${id}/receive`, { method: 'PUT' });
    fetchData();
  };


  // --- Custom Live SVG Chart ---
  // Renders inventory items with safety minimums (red line) and capacity caps.
  const renderInventoryChart = () => {
    if (items.length === 0) {
      return (
        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          Onboarding inventory assets to display live stock telemetry...
        </div>
      );
    }

    const maxChartVal = Math.max(...items.map(item => Math.max(item.maxStockLevel, item.currentStock))) || 200;
    const chartHeight = 160;
    const paddingX = 40;
    const paddingY = 20;

    return (
      <div className="svg-chart-container">
        <svg style={{ width: '100%', height: '100%' }}>
          {/* Y-Axis lines */}
          {[0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const y = chartHeight - ratio * (chartHeight - paddingY * 2);
            const val = Math.round(ratio * maxChartVal);
            return (
              <g key={idx}>
                <line x1="40" y1={y} x2="95%" y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="3,3" />
                <text x="5" y={y + 4} fill="var(--text-muted)" fontSize="10">{val}</text>
              </g>
            );
          })}

          {/* Render Bars for each Item */}
          {items.map((item, idx) => {
            const barCount = items.length;
            const barWidth = Math.min(30, (80 / barCount)); // scale based on item size
            const spacing = (100 - 10) / barCount;
            const xPercent = 8 + idx * spacing;
            const xCoord = `${xPercent}%`;

            // Calculate heights
            const currentStockY = chartHeight - (item.currentStock / maxChartVal) * (chartHeight - paddingY * 2);
            const capY = chartHeight - (item.maxStockLevel / maxChartVal) * (chartHeight - paddingY * 2);
            const minReorderY = chartHeight - (item.minStockLevel / maxChartVal) * (chartHeight - paddingY * 2);

            const isStockout = item.currentStock === 0;
            const isDanger = item.currentStock < item.minStockLevel;

            // Bar Color
            const barColor = isStockout ? 'var(--danger)' : isDanger ? 'var(--warning)' : 'var(--primary)';

            return (
              <g key={item.id} className="chart-bar-group">
                {/* Max Cap Indicator Line */}
                <line x1={`calc(${xCoord} - 6px)`} y1={capY} x2={`calc(${xCoord} + 12px)`} y2={capY} stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="2,2" />
                
                {/* Current Stock Bar */}
                <rect
                  x={`calc(${xCoord} - 3px)`}
                  y={currentStockY}
                  width="10"
                  height={chartHeight - currentStockY}
                  fill={barColor}
                  opacity="0.85"
                  rx="2"
                  style={{ transition: 'all 0.5s ease' }}
                />

                {/* Glow Dot on Top of Bar */}
                {!isStockout && (
                  <circle
                    cx={xCoord}
                    cy={currentStockY}
                    r="3"
                    fill={barColor}
                    filter="drop-shadow(0px 0px 4px rgba(255,255,255,0.5))"
                  />
                )}

                {/* Safety Min Reorder Point Dot */}
                <circle
                  cx={xCoord}
                  cy={minReorderY}
                  r="4"
                  fill="var(--danger)"
                  opacity="0.9"
                  title="Safety Reorder Threshold"
                />

                {/* X-axis Label (SKU suffix or name) */}
                <text
                  x={xCoord}
                  y={chartHeight + 14}
                  fill="var(--text-secondary)"
                  fontSize="9"
                  textAnchor="middle"
                >
                  {item.sku.split('-').pop()}
                </text>

                {/* Hover overlay text */}
                <title>{`${item.name}\nStock: ${item.currentStock}/${item.maxStockLevel}\nSafety Min: ${item.minStockLevel}`}</title>
              </g>
            );
          })}
          {/* Axis border */}
          <line x1="36" y1={chartHeight} x2="95%" y2={chartHeight} stroke="rgba(255,255,255,0.1)" />
        </svg>
      </div>
    );
  };


  return (
    <div className="erp-container">
      {/* Sidebar Command Center */}
      <aside className="erp-sidebar">
        <div className="sidebar-logo">
          <Layers size={24} style={{ color: 'var(--secondary)' }} />
          <span className="logo-text">APEX INVENTORY</span>
        </div>
        
        <nav className="sidebar-nav">
          <div
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            <Boxes size={18} />
            <span>Items Catalog</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'suppliers' ? 'active' : ''}`}
            onClick={() => setActiveTab('suppliers')}
          >
            <Truck size={18} />
            <span>Suppliers Portal</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <FileSpreadsheet size={18} />
            <span>Procurement Ledger</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            <Terminal size={18} />
            <span>Audit Ledger</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div>Simulation status:</div>
          <div className="db-status-pill">
            <div className={`db-dot ${simSpeed > 0 ? '' : 'pulse-warning'}`} style={{ backgroundColor: simSpeed > 0 ? 'var(--primary)' : 'var(--danger)', boxShadow: simSpeed > 0 ? '0 0 8px var(--primary)' : '0 0 8px var(--danger)' }}></div>
            <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>{simSpeed > 0 ? `RUNNING (${simSpeed}x)` : 'PAUSED'}</span>
          </div>
          <div className="db-status-pill" style={{ marginTop: '6px' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>Day Count: {simDay}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="erp-main-content">
        
        {/* Active Header */}
        <header className="page-header">
          <div className="page-title">
            <h1>
              {activeTab === 'dashboard' && 'Enterprise Dashboard'}
              {activeTab === 'inventory' && 'Materials Catalog'}
              {activeTab === 'suppliers' && 'Supplier Directory'}
              {activeTab === 'orders' && 'Procurement Operations'}
              {activeTab === 'logs' && 'ERP Compliance Ledger'}
            </h1>
            <p>
              {activeTab === 'dashboard' && 'Real-time supply chain operations, financial positions, and MRP control panel.'}
              {activeTab === 'inventory' && 'Hybrid SQL relational item balances mapped with flexible NoSQL specifications.'}
              {activeTab === 'suppliers' && 'Vendor profile cards, credit performance ratings, and logistical disruption tools.'}
              {activeTab === 'orders' && 'Material Requirements Planning (MRP) reorders and active procurement purchase flows.'}
              {activeTab === 'logs' && 'NoSQL audit entries documenting system events, stock changes, and workflow traces.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-danger" onClick={handleResetSystem} disabled={isResetting}>
              <RefreshCw size={14} className={isResetting ? 'spin' : ''} />
              <span>Reset ERP</span>
            </button>
            {activeTab === 'inventory' && (
              <button className="btn btn-primary" onClick={handleOpenItemCreate}>
                <Plus size={16} />
                <span>Onboard Material</span>
              </button>
            )}
            {activeTab === 'suppliers' && (
              <button className="btn btn-primary" onClick={handleOpenSupplierCreate}>
                <Plus size={16} />
                <span>Register Vendor</span>
              </button>
            )}
            {activeTab === 'orders' && (
              <button className="btn btn-primary" onClick={handleOpenOrderCreate}>
                <Plus size={16} />
                <span>Create Purchase Order</span>
              </button>
            )}
          </div>
        </header>

        {/* -------------------- TAB CONTENT: DASHBOARD -------------------- */}
        {activeTab === 'dashboard' && (
          <div>
            {/* KPI Cards Row */}
            <div className="kpi-grid">
              <div className="glass-card kpi-card">
                <div>
                  <div className="kpi-title">Liquidity Pool</div>
                  <div className="kpi-value">${simStats.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                  <div className="kpi-subtext">ERP Cash Reserves Balance</div>
                </div>
                <div className="kpi-icon-wrapper primary">
                  <DollarSign size={20} />
                </div>
              </div>

              <div className="glass-card kpi-card">
                <div>
                  <div className="kpi-title">Outbound Sales</div>
                  <div className="kpi-value">{simStats.totalSales} <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>units</span></div>
                  <div className="kpi-subtext">Total Gross Revenue: ${simStats.totalRevenue.toLocaleString()}</div>
                </div>
                <div className="kpi-icon-wrapper secondary">
                  <TrendingUp size={20} />
                </div>
              </div>

              <div className="glass-card kpi-card">
                <div>
                  <div className="kpi-title">MRP Orders</div>
                  <div className="kpi-value">{simStats.totalOrdersPlaced}</div>
                  <div className="kpi-subtext">Pending: {simStats.totalOrdersPlaced - simStats.totalOrdersReceived} shipments</div>
                </div>
                <div className="kpi-icon-wrapper accent">
                  <Layers size={20} />
                </div>
              </div>

              <div className="glass-card kpi-card" style={{ borderColor: simStats.stockoutsTriggered > 3 ? 'var(--danger-glow)' : 'var(--card-border)' }}>
                <div>
                  <div className="kpi-title">Logistics Alerts</div>
                  <div className="kpi-value" style={{ color: simStats.stockoutsTriggered > 3 ? 'var(--danger)' : 'var(--text-primary)' }}>{simStats.stockoutsTriggered}</div>
                  <div className="kpi-subtext">Stockouts & failed deliveries</div>
                </div>
                <div className={`kpi-icon-wrapper ${simStats.stockoutsTriggered > 3 ? 'danger' : 'warning'}`}>
                  <AlertTriangle size={20} />
                </div>
              </div>
            </div>

            {/* Dashboard Core Layout */}
            <div className="dashboard-grid">
              
              {/* Left Column: Telemetry & Feeds */}
              <div>
                {/* Inventory Chart */}
                <div className="glass-card section-card">
                  <div className="section-title">
                    <Activity size={18} style={{ color: 'var(--primary)' }} />
                    <span>Warehouse Telemetry (Current vs Safety Min Thresholds)</span>
                  </div>
                  {renderInventoryChart()}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '16px', fontSize: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '8px', height: '8px', backgroundColor: 'var(--primary)' }}></div>
                      <span>Safe Stock level</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '8px', height: '8px', backgroundColor: 'var(--warning)' }}></div>
                      <span>Stock below safety point</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '8px', height: '8px', backgroundColor: 'var(--danger)' }}></div>
                      <span>Critical Stockout</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', border: '2px solid var(--danger)' }}></div>
                      <span>MRP reorder trigger</span>
                    </div>
                  </div>
                </div>

                {/* Stock Balances Overview Grid */}
                <div className="glass-card section-card">
                  <div className="section-title">
                    <Package size={18} style={{ color: 'var(--accent)' }} />
                    <span>Inventory Balances & Safety Audit</span>
                  </div>
                  <div className="table-container">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>SKU</th>
                          <th>Material Name</th>
                          <th>Category</th>
                          <th>Supplier</th>
                          <th>Stock Level</th>
                          <th>Reorder Point</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.slice(0, 5).map(item => {
                          const isDanger = item.currentStock < item.minStockLevel;
                          return (
                            <tr key={item.id}>
                              <td style={{ fontWeight: 600 }}>{item.sku}</td>
                              <td>{item.name}</td>
                              <td>{item.category}</td>
                              <td>{item.supplier?.name || 'Unassigned'}</td>
                              <td style={{ fontWeight: 700, color: isDanger ? 'var(--warning)' : 'var(--text-primary)' }}>
                                {item.currentStock} / {item.maxStockLevel}
                              </td>
                              <td>{item.minStockLevel} (safety)</td>
                              <td>
                                <span className={`badge ${item.status === 'Active' ? 'active' : item.status === 'Out of Stock' ? 'oos' : 'inactive'}`}>
                                  {item.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Right Column: Simulation Controls & Activity Feed */}
              <div>
                {/* Simulation Control Card */}
                <div className="glass-card section-card">
                  <div className="section-title">
                    <Sparkles size={18} style={{ color: 'var(--secondary)' }} />
                    <span>Operations Control Center</span>
                  </div>
                  <div className="sim-controls-panel">
                    <div className="sim-metric-row">
                      <span>Simulated Day Count</span>
                      <span className="sim-metric-val" style={{ color: 'var(--secondary)' }}>Day {simDay}</span>
                    </div>

                    <div style={{ margin: '8px 0' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Simulation Status & Speed</label>
                      <div className="sim-speed-buttons">
                        <button
                          className={`btn btn-speed ${simSpeed === 0 ? 'active' : ''}`}
                          onClick={handleSimStop}
                        >
                          <Pause size={12} />
                          <span>Pause</span>
                        </button>
                        <button
                          className={`btn btn-speed ${simSpeed === 1 ? 'active' : ''}`}
                          onClick={() => handleSimSpeed(1)}
                        >
                          <Play size={12} />
                          <span>1x</span>
                        </button>
                        <button
                          className={`btn btn-speed ${simSpeed === 5 ? 'active' : ''}`}
                          onClick={() => handleSimSpeed(5)}
                        >
                          <span>5x</span>
                        </button>
                        <button
                          className={`btn btn-speed ${simSpeed === 20 ? 'active' : ''}`}
                          onClick={() => handleSimSpeed(20)}
                        >
                          <span>20x</span>
                        </button>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '14px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Supply Chain Disruption Tools</label>
                      <div className="disruption-grid">
                        {suppliers.map(sup => {
                          const isDisrupted = disruptedSuppliers.includes(sup.id);
                          return (
                            <div className="disruption-card" key={sup.id}>
                              <div>
                                <span className="disruption-name" style={{ fontWeight: 600 }}>{sup.name}</span>
                                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Lead delay: {isDisrupted ? 'Double (6-12 days)' : 'Standard (3-6 days)'}</div>
                              </div>
                              <button
                                className={`btn ${isDisrupted ? 'btn-danger' : 'btn-secondary'}`}
                                style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                onClick={() => handleToggleDisruption(sup.id)}
                              >
                                {isDisrupted ? 'Clear delay' : 'Cause delay'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '14px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Trigger Category Demand Shocks</label>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                        {['Electronics', 'Retail Apparel', 'IT Hardware'].map(cat => {
                          const hasSpike = activeDemandSpikes[cat] !== undefined && activeDemandSpikes[cat] > 0;
                          return (
                            <button
                              key={cat}
                              className={`btn ${hasSpike ? 'btn-danger' : ''}`}
                              style={{ padding: '6px 10px', fontSize: '0.7rem' }}
                              onClick={() => handleTriggerSpike(cat)}
                              disabled={hasSpike}
                            >
                              <Zap size={10} style={{ color: hasSpike ? 'red' : 'inherit' }} />
                              <span>{cat} {hasSpike ? `Spiked (${activeDemandSpikes[cat]}d)` : 'Spike'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audit Logs Live Activity Feed */}
                <div className="glass-card section-card">
                  <div className="section-title">
                    <Terminal size={18} style={{ color: 'var(--primary)' }} />
                    <span>ERP Activity Ledger (NoSQL Logs)</span>
                  </div>
                  <div className="audit-logs-feed">
                    {logs.map((log, idx) => {
                      let cssClass = '';
                      if (log.action === 'STOCK_REPLENISHMENT_ARRIVED') cssClass = 'po_delivery';
                      else if (log.action === 'MRP_AUTO_REORDER_SENT') cssClass = 'mrp_auto';
                      else if (log.action === 'ITEM_OUT_OF_STOCK' || log.action === 'RETAIL_SALE_FAILED_STOCKOUT') cssClass = 'danger';
                      else if (log.action.includes('SPIKE')) cssClass = 'warning';
                      else if (log.action.includes('CREATE') || log.action.includes('UPDATE')) cssClass = 'sale';

                      return (
                        <div className={`log-item ${cssClass}`} key={log._id || idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <span className="log-actor" style={{ color: 'var(--text-primary)' }}>{log.actor}</span>
                            <span className="log-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.65rem', marginBottom: '4px' }}>{log.action}</div>
                          <div className="log-details">{log.details?.message || JSON.stringify(log.details)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* -------------------- TAB CONTENT: ITEMS CATALOG -------------------- */}
        {activeTab === 'inventory' && (
          <div>
            <div className="dashboard-grid" style={{ gridTemplateColumns: selectedItemSpecs ? '1.8fr 1.2fr' : '1fr' }}>
              {/* Left Column: Standard List */}
              <div className="glass-card section-card">
                <div className="table-container">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Material Name</th>
                        <th>Category</th>
                        <th>Purchase Cost</th>
                        <th>Selling Price</th>
                        <th>Stock Available</th>
                        <th>Reorder safety</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(item => {
                        const isOos = item.currentStock === 0;
                        const isDanger = item.currentStock < item.minStockLevel;
                        
                        return (
                          <tr
                            key={item.id}
                            style={{ cursor: 'pointer', backgroundColor: selectedItemSpecs?.id === item.id ? 'rgba(255,255,255,0.02)' : '' }}
                            onClick={() => setSelectedItemSpecs(item)}
                          >
                            <td style={{ fontWeight: 700 }}>{item.sku}</td>
                            <td>{item.name}</td>
                            <td>{item.category}</td>
                            <td>${parseFloat(item.purchasePrice).toFixed(2)}</td>
                            <td>${parseFloat(item.sellingPrice).toFixed(2)}</td>
                            <td style={{ fontWeight: 700, color: isOos ? 'var(--danger)' : isDanger ? 'var(--warning)' : 'var(--text-primary)' }}>
                              {item.currentStock} / {item.maxStockLevel}
                            </td>
                            <td>{item.minStockLevel} units</td>
                            <td>
                              <span className={`badge ${item.status === 'Active' ? 'active' : item.status === 'Out of Stock' ? 'oos' : 'inactive'}`}>
                                {item.status}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px' }} onClick={e => e.stopPropagation()}>
                                <button className="btn" style={{ padding: '6px' }} onClick={() => handleOpenItemEdit(item)}>
                                  <Edit size={14} />
                                </button>
                                <button className="btn btn-danger" style={{ padding: '6px' }} onClick={() => handleDeleteItem(item.id)}>
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right Column: NoSQL Custom Spec subpanel */}
              {selectedItemSpecs && (
                <div className="glass-card section-card" style={{ borderColor: 'var(--secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Globe size={18} style={{ color: 'var(--secondary)' }} />
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 600 }}>Custom Specifications</h3>
                    </div>
                    <button className="btn" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => setSelectedItemSpecs(null)}>
                      Close panel
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <h4 style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '4px' }}>{selectedItemSpecs.name}</h4>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>SKU Ref: {selectedItemSpecs.sku}</span>
                    </div>

                    <div className="sim-metric-row">
                      <span>Origin Country</span>
                      <span style={{ fontWeight: 600 }}>{selectedItemSpecs.originCountry}</span>
                    </div>

                    <div className="sim-metric-row">
                      <span>Hazardous Material</span>
                      <span className={`badge ${selectedItemSpecs.hazardousMaterial ? 'oos' : 'active'}`} style={{ fontSize: '0.65rem' }}>
                        {selectedItemSpecs.hazardousMaterial ? 'HAZMAT WARNING' : 'SAFE / SECURE'}
                      </span>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>NoSQL Spec Document:</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {Object.entries(selectedItemSpecs.specifications || {}).length === 0 ? (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No custom specifications added for this material.</div>
                        ) : (
                          Object.entries(selectedItemSpecs.specifications).map(([key, val]) => (
                            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px', fontSize: '0.75rem' }}>
                              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{key.replace(/_/g, ' ')}</span>
                              <span style={{ fontWeight: 600 }}>{val}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* -------------------- TAB CONTENT: SUPPLIERS -------------------- */}
        {activeTab === 'suppliers' && (
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {suppliers.map(sup => {
              const isDisrupted = disruptedSuppliers.includes(sup.id);
              return (
                <div key={sup.id} className="glass-card" style={{ padding: '24px', borderColor: isDisrupted ? 'var(--danger-glow)' : 'var(--card-border)' }}>
                  
                  {/* Supplier Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)' }}>{sup.code}</span>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 600, margin: '2px 0 6px 0' }}>{sup.name}</h3>
                      <span className={`badge ${sup.status === 'Active' ? 'active' : 'inactive'}`}>{sup.status}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--warning)' }}>{parseFloat(sup.rating).toFixed(1)}</span>
                        <span style={{ color: 'var(--warning)', fontSize: '0.85rem' }}>★</span>
                      </div>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Credit Score</span>
                    </div>
                  </div>

                  {/* Supplier Body */}
                  <div style={{ fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.03)', padding: '12px 0', margin: '12px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Contact:</span>
                      <span style={{ fontWeight: 500 }}>{sup.contactName || 'Unlisted'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Email:</span>
                      <span style={{ fontWeight: 500 }}>{sup.email || 'Unlisted'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Phone:</span>
                      <span style={{ fontWeight: 500 }}>{sup.phone || 'Unlisted'}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', marginTop: '4px' }}>
                      <span style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Address:</span>
                      <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{sup.address || 'Unlisted'}</span>
                    </div>
                  </div>

                  {/* Supplier Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                      className={`btn ${isDisrupted ? 'btn-danger' : 'btn-secondary'}`}
                      style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                      onClick={() => handleToggleDisruption(sup.id)}
                    >
                      <Clock size={12} />
                      <span>{isDisrupted ? 'Normalize logistics' : 'Disrupt supply'}</span>
                    </button>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn" style={{ padding: '6px' }} onClick={() => handleOpenSupplierEdit(sup)}>
                        <Edit size={12} />
                      </button>
                      <button className="btn btn-danger" style={{ padding: '6px' }} onClick={() => handleDeleteSupplier(sup.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* -------------------- TAB CONTENT: ORDERS -------------------- */}
        {activeTab === 'orders' && (
          <div className="glass-card section-card">
            <div className="table-container">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>PO Number</th>
                    <th>Supplier</th>
                    <th>Subtotal Amount</th>
                    <th>Status</th>
                    <th>Order Date</th>
                    <th>Transit / Delivery Date</th>
                    <th>Material Line items</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => {
                    const isDisrupted = disruptedSuppliers.includes(order.supplierId);
                    return (
                      <tr key={order.id}>
                        <td style={{ fontWeight: 700 }}>{order.poNumber}</td>
                        <td>{order.supplier?.name || 'Unassigned'}</td>
                        <td style={{ fontWeight: 700 }}>${parseFloat(order.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        <td>
                          <span className={`badge ${order.status.toLowerCase()}`}>
                            {order.status}
                          </span>
                        </td>
                        <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                        <td style={{ color: isDisrupted && order.status === 'Sent' ? 'var(--danger)' : 'var(--text-secondary)' }}>
                          {order.status === 'Sent' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>{new Date(order.deliveryDate).toLocaleDateString()}</span>
                              {isDisrupted && <AlertTriangle size={12} style={{ color: 'var(--danger)' }} title="Supplier Disrupted!" />}
                            </div>
                          ) : order.status === 'Received' ? (
                            'Arrived / Completed'
                          ) : (
                            'Pending Shipment'
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.75rem' }}>
                            {order.orderItems?.map(line => (
                              <div key={line.id} style={{ color: 'var(--text-secondary)' }}>
                                {line.item?.name || 'Unknown item'} x <strong>{line.quantity} units</strong>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {order.status === 'Draft' && (
                              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.7rem' }} onClick={() => handleApproveOrder(order.id)}>
                                Approve PO
                              </button>
                            )}
                            {order.status === 'Approved' && (
                              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.7rem' }} onClick={() => handleSendOrder(order.id)}>
                                Commit & Send PO
                              </button>
                            )}
                            {order.status === 'Sent' && (
                              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.7rem' }} onClick={() => handleReceiveOrder(order.id)}>
                                Receive Stock
                              </button>
                            )}
                            {order.status === 'Received' && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Logged in ledger</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* -------------------- TAB CONTENT: AUDIT LEDGER -------------------- */}
        {activeTab === 'logs' && (
          <div>
            {/* Grid Split: Audit Logs on Left, Transactions Stock Ledger on Right */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: '1.2fr 0.8fr' }}>
              {/* Left Column: NoSQL System Audit logs */}
              <div className="glass-card section-card">
                <div className="section-title">
                  <Terminal size={18} style={{ color: 'var(--secondary)' }} />
                  <span>SAP compliance log ledger (MongoDB NoSQL documents)</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {logs.map((log, idx) => (
                    <div key={log._id || idx} style={{ padding: '14px', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--card-border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.75rem' }}>
                        <strong style={{ color: 'var(--secondary)' }}>{log.actor}</strong>
                        <span style={{ color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>{log.action}</div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>{log.details?.message || JSON.stringify(log.details)}</p>
                      <pre style={{ fontSize: '0.65rem', padding: '8px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', overflowX: 'auto', color: 'var(--text-muted)' }}>
                        {JSON.stringify(log.details || {}, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: SQL Relational Transaction Stock Movements */}
              <div className="glass-card section-card">
                <div className="section-title">
                  <Activity size={18} style={{ color: 'var(--primary)' }} />
                  <span>Warehouse Transaction Ledger (Sequelize SQL)</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {transactions.map(tx => {
                    const isPositive = tx.quantity > 0;
                    return (
                      <div key={tx.id} style={{ padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px', borderLeft: `3px solid ${isPositive ? 'var(--primary)' : 'var(--danger)'}`, fontSize: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>{tx.item?.sku || 'Unknown'}</strong>
                          <span style={{ fontWeight: 700, color: isPositive ? 'var(--primary)' : 'var(--danger)' }}>
                            {isPositive ? '+' : ''}{tx.quantity} units
                          </span>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem', marginBottom: '4px' }}>{tx.item?.name}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', display: 'flex', justifyContent: 'space-between' }}>
                          <span>Type: {tx.transactionType}</span>
                          <span>{new Date(tx.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: '4px', borderTop: '1px solid rgba(255,255,255,0.02)', paddingTop: '4px', fontSize: '0.7rem', fontStyle: 'italic' }}>
                          {tx.notes}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* -------------------- MODAL DIALOGS -------------------- */}

      {/* A. MATERIAL ONBOARD / EDIT DIALOG */}
      {showItemModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-card">
            <div className="modal-header">
              <h2>{editingItem ? 'Modify Warehouse Material' : 'Onboard New Material'}</h2>
              <button className="btn" onClick={() => setShowItemModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Unique SKU Code</label>
                    <input
                      type="text"
                      className="form-control"
                      value={itemForm.sku}
                      onChange={e => setItemForm({ ...itemForm, sku: e.target.value })}
                      required
                      disabled={!!editingItem}
                    />
                  </div>
                  <div className="form-group">
                    <label>Material Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={itemForm.name}
                      onChange={e => setItemForm({ ...itemForm, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Material Description</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={itemForm.description}
                    onChange={e => setItemForm({ ...itemForm, description: e.target.value })}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Product Category</label>
                    <select
                      className="form-control"
                      value={itemForm.category}
                      onChange={e => setItemForm({ ...itemForm, category: e.target.value })}
                    >
                      <option value="Electronics">Electronics</option>
                      <option value="Retail Apparel">Retail Apparel</option>
                      <option value="IT Hardware">IT Hardware</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Vendor Supplier</label>
                    <select
                      className="form-control"
                      value={itemForm.supplierId}
                      onChange={e => setItemForm({ ...itemForm, supplierId: e.target.value })}
                      required
                    >
                      <option value="">Select Vendor...</option>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Purchase Price (Cost)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={itemForm.purchasePrice}
                      onChange={e => setItemForm({ ...itemForm, purchasePrice: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Selling Retail Price</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={itemForm.sellingPrice}
                      onChange={e => setItemForm({ ...itemForm, sellingPrice: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className="form-group">
                    <label>Starting Stock</label>
                    <input
                      type="number"
                      className="form-control"
                      value={itemForm.currentStock}
                      onChange={e => setItemForm({ ...itemForm, currentStock: e.target.value })}
                      required
                      disabled={!!editingItem}
                    />
                  </div>
                  <div className="form-group">
                    <label>Reorder Point (Min)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={itemForm.minStockLevel}
                      onChange={e => setItemForm({ ...itemForm, minStockLevel: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Warehouse Cap (Max)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={itemForm.maxStockLevel}
                      onChange={e => setItemForm({ ...itemForm, maxStockLevel: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '14px', marginTop: '10px' }}>
                  <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--secondary)', marginBottom: '8px' }}>Flexible NoSQL Specifications</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Origin Country</label>
                      <input
                        type="text"
                        className="form-control"
                        value={itemForm.originCountry}
                        onChange={e => setItemForm({ ...itemForm, originCountry: e.target.value })}
                      />
                    </div>
                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', height: '100%', paddingTop: '24px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={itemForm.hazardousMaterial}
                          onChange={e => setItemForm({ ...itemForm, hazardousMaterial: e.target.checked })}
                        />
                        <span>Hazardous Material (HAZMAT)</span>
                      </label>
                    </div>
                  </div>

                  <div className="spec-list">
                    <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Additional Specifications Dictionary:</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '8px 0' }}>
                      {Object.entries(itemForm.specifications).map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-secondary)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>
                          <span>{k}: <strong>{v}</strong></span>
                          <button type="button" className="btn" style={{ padding: '2px 4px', fontSize: '0.65rem' }} onClick={() => handleRemoveSpec(k)}>×</button>
                        </div>
                      ))}
                    </div>
                    <div className="spec-input-row">
                      <input type="text" placeholder="Key (e.g. Memory)" className="form-control" style={{ padding: '6px 10px', fontSize: '0.75rem' }} value={specKey} onChange={e => setSpecKey(e.target.value)} />
                      <input type="text" placeholder="Value (e.g. 16GB DDR5)" className="form-control" style={{ padding: '6px 10px', fontSize: '0.75rem' }} value={specVal} onChange={e => setSpecVal(e.target.value)} />
                      <button type="button" className="btn" style={{ padding: '6px 10px' }} onClick={handleAddSpec}>Add</button>
                    </div>
                  </div>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowItemModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Material</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B. SUPPLIER CREATE / EDIT DIALOG */}
      {showSupplierModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-card">
            <div className="modal-header">
              <h2>{editingSupplier ? 'Modify Vendor Profile' : 'Register New Vendor'}</h2>
              <button className="btn" onClick={() => setShowSupplierModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveSupplier}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Vendor Code</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supplierForm.code}
                      onChange={e => setSupplierForm({ ...supplierForm, code: e.target.value })}
                      required
                      disabled={!!editingSupplier}
                    />
                  </div>
                  <div className="form-group">
                    <label>Company Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supplierForm.name}
                      onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Contact Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supplierForm.contactName}
                      onChange={e => setSupplierForm({ ...supplierForm, contactName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      value={supplierForm.email}
                      onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="text"
                      className="form-control"
                      value={supplierForm.phone}
                      onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Credit Performance Rating (1.0 to 5.0)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      className="form-control"
                      value={supplierForm.rating}
                      onChange={e => setSupplierForm({ ...supplierForm, rating: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Mailing Address</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={supplierForm.address}
                    onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Vendor Status</label>
                  <select
                    className="form-control"
                    value={supplierForm.status}
                    onChange={e => setSupplierForm({ ...supplierForm, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowSupplierModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Vendor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* C. MANUAL PURCHASE ORDER DIALOG */}
      {showOrderModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-card" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h2>Draft Purchase Order</h2>
              <button className="btn" onClick={() => setShowOrderModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveOrder}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Select Vendor Supplier</label>
                  <select
                    className="form-control"
                    value={orderSupplierId}
                    onChange={e => {
                      setOrderSupplierId(e.target.value);
                      setManualOrderItems([]); // Clear items since different suppliers supply different items
                    }}
                    required
                  >
                    <option value="">Select Vendor...</option>
                    {suppliers.filter(s => s.status === 'Active').map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>

                {orderSupplierId && (
                  <div style={{ marginTop: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Material Line Items</label>
                      <select
                        className="form-control"
                        style={{ width: '220px', padding: '6px 10px', fontSize: '0.75rem' }}
                        onChange={e => {
                          handleAddOrderItemRow(e.target.value);
                          e.target.value = ''; // Reset select
                        }}
                        defaultValue=""
                      >
                        <option value="">Add item to PO...</option>
                        {items
                          .filter(item => item.supplierId === orderSupplierId)
                          .map(item => (
                            <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>
                          ))}
                      </select>
                    </div>

                    <div className="spec-list" style={{ padding: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                      {manualOrderItems.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '20px 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Select materials from the dropdown to add line items to this purchase order.
                        </div>
                      ) : (
                        manualOrderItems.map((line, idx) => {
                          const targetItem = items.find(i => i.id === line.itemId);
                          return (
                            <div key={line.itemId} style={{ display: 'grid', gridTemplateColumns: '3fr 1.5fr 1fr 0.5fr', gap: '10px', alignItems: 'center', backgroundColor: 'var(--bg-secondary)', padding: '8px', borderRadius: '4px', marginBottom: '6px', fontSize: '0.75rem' }}>
                              <span>{targetItem?.name} <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>({targetItem?.sku})</span></span>
                              <span>Cost: ${parseFloat(targetItem?.purchasePrice).toFixed(2)}</span>
                              <input
                                type="number"
                                min="1"
                                className="form-control"
                                style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                value={line.quantity}
                                onChange={e => handleManualOrderQtyChange(idx, e.target.value)}
                                required
                              />
                              <button type="button" className="btn btn-danger" style={{ padding: '4px' }} onClick={() => handleRemoveOrderItemRow(idx)}>×</button>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {manualOrderItems.length > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px', fontWeight: 700, fontSize: '0.85rem' }}>
                        Estimated Total Amount: $
                        {manualOrderItems.reduce((acc, curr) => {
                          const item = items.find(i => i.id === curr.itemId);
                          return acc + (curr.quantity * (item?.purchasePrice || 0));
                        }, 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                    )}
                  </div>
                )}

              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowOrderModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={!orderSupplierId || manualOrderItems.length === 0}>Create Draft PO</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
