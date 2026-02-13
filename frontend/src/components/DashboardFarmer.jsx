import React, { useState, useEffect } from 'react';
import { createBatch, getBatches, addBatchEvent } from '../api';
import SensorChart from './SensorChart';

const STATUS_MAP = {
    planted: { badge: 'badge-info', label: '🌱 Planted' },
    harvested: { badge: 'badge-success', label: '🌾 Harvested' },
    processing: { badge: 'badge-warning', label: '⚙️ Processing' },
    in_transit: { badge: 'badge-info', label: '🚚 In Transit' },
    delivered: { badge: 'badge-success', label: '✅ Delivered' },
};

function DashboardFarmer({ user }) {
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newBatch, setNewBatch] = useState({ crop_type: '', location: '', quantity: '' });
    const [creating, setCreating] = useState(false);
    const [eventModal, setEventModal] = useState(null);
    const [eventType, setEventType] = useState('HARVEST');

    const fetchBatches = async () => {
        try {
            const data = await getBatches();
            setBatches(data);
        } catch (e) {
            console.error('Failed to fetch batches:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchBatches(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!newBatch.crop_type || !newBatch.quantity) return;
        setCreating(true);
        try {
            await createBatch({
                crop_type: newBatch.crop_type,
                farmer_id: user?.id || 1,
                quantity: parseFloat(newBatch.quantity),
                location: newBatch.location,
            });
            setNewBatch({ crop_type: '', location: '', quantity: '' });
            await fetchBatches();
        } catch (e) {
            alert('Failed to create batch: ' + (e.response?.data?.detail || e.message));
        } finally {
            setCreating(false);
        }
    };

    const handleAddEvent = async (batchId) => {
        try {
            await addBatchEvent(batchId, {
                event_type: eventType,
                actor_id: user?.id || 1,
                data: { source: 'farmer_dashboard' },
            });
            setEventModal(null);
            await fetchBatches();
        } catch (e) {
            alert('Failed: ' + (e.response?.data?.detail || e.message));
        }
    };

    const statusInfo = (s) => STATUS_MAP[s] || { badge: 'badge-default', label: s };

    return (
        <div className="fade-in">
            <h2 style={{ marginBottom: '4px' }}>Farmer Dashboard</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
                Manage your crop batches and track their journey
            </p>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon blue">🌾</div>
                    <div>
                        <div className="stat-value">{batches.length}</div>
                        <div className="stat-label">Total Batches</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">✅</div>
                    <div>
                        <div className="stat-value">{batches.filter(b => b.status === 'harvested').length}</div>
                        <div className="stat-label">Harvested</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon amber">⚙️</div>
                    <div>
                        <div className="stat-value">{batches.filter(b => b.status === 'processing').length}</div>
                        <div className="stat-label">Processing</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon cyan">📦</div>
                    <div>
                        <div className="stat-value">{batches.reduce((s, b) => s + (b.quantity || 0), 0).toFixed(0)}</div>
                        <div className="stat-label">Total Quantity (kg)</div>
                    </div>
                </div>
            </div>

            {/* Create Batch */}
            <div className="card">
                <div className="card-header">
                    <div>
                        <div className="card-title">➕ Register New Batch</div>
                        <div className="card-subtitle">Create a new crop batch to start tracking</div>
                    </div>
                </div>
                <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Crop Type</label>
                        <input className="input" placeholder="e.g. Wheat, Rice" value={newBatch.crop_type}
                            onChange={e => setNewBatch({ ...newBatch, crop_type: e.target.value })} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Location</label>
                        <input className="input" placeholder="e.g. Pune, India" value={newBatch.location}
                            onChange={e => setNewBatch({ ...newBatch, location: e.target.value })} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Quantity (kg)</label>
                        <input className="input" type="number" placeholder="500" value={newBatch.quantity}
                            onChange={e => setNewBatch({ ...newBatch, quantity: e.target.value })} />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={creating} style={{ height: '44px' }}>
                        {creating ? '⏳' : '🌱 Create'}
                    </button>
                </form>
            </div>

            {/* Batches Table */}
            <div className="card">
                <div className="card-header">
                    <div>
                        <div className="card-title">📋 Your Batches</div>
                        <div className="card-subtitle">{batches.length} batch{batches.length !== 1 ? 'es' : ''} registered</div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={fetchBatches}>🔄 Refresh</button>
                </div>

                {loading ? (
                    <p className="loading-pulse">Loading batches...</p>
                ) : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th><th>Crop</th><th>Quantity</th><th>Location</th>
                                    <th>Status</th><th>Created</th><th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {batches.map(batch => (
                                    <tr key={batch.id}>
                                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>#{batch.id}</td>
                                        <td>{batch.crop_type}</td>
                                        <td>{batch.quantity} kg</td>
                                        <td>{batch.location || '—'}</td>
                                        <td>
                                            <span className={`badge ${statusInfo(batch.status).badge}`}>
                                                {statusInfo(batch.status).label}
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.8rem' }}>
                                            {new Date(batch.created_at).toLocaleDateString()}
                                        </td>
                                        <td>
                                            <button className="btn btn-ghost btn-sm"
                                                onClick={() => setEventModal(batch.id)}>
                                                ➕ Event
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {batches.length === 0 && (
                                    <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                        No batches yet. Create your first batch above!
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Event Modal */}
            {eventModal && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', zIndex: 200,
                }} onClick={() => setEventModal(null)}>
                    <div className="card fade-in" style={{ maxWidth: '400px', width: '90%' }} onClick={e => e.stopPropagation()}>
                        <div className="card-title" style={{ marginBottom: '16px' }}>
                            Add Event to Batch #{eventModal}
                        </div>
                        <div className="form-group">
                            <label className="form-label">Event Type</label>
                            <select className="input" value={eventType} onChange={e => setEventType(e.target.value)}>
                                <option value="HARVEST">🌾 Harvest</option>
                                <option value="PROCESS">⚙️ Process</option>
                                <option value="TRANSFER">🚚 Transfer</option>
                                <option value="STORE">📦 Store</option>
                                <option value="QUALITY_CHECK">🔬 Quality Check</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button className="btn btn-primary" onClick={() => handleAddEvent(eventModal)} style={{ flex: 1 }}>
                                ✅ Add Event
                            </button>
                            <button className="btn btn-ghost" onClick={() => setEventModal(null)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Sensor Chart */}
            <SensorChart />
        </div>
    );
}

export default DashboardFarmer;
