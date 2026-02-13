import React, { useState, useEffect } from 'react';
import { verifyBatch } from '../api';

function DashboardBuyer() {
    const [batchId, setBatchId] = useState('');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!batchId) return;
        setLoading(true);
        setError('');
        try {
            const result = await verifyBatch(batchId);
            setData(result);
        } catch (e) {
            setError(e.response?.data?.detail || 'Batch not found');
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fade-in">
            <h2 style={{ marginBottom: '4px' }}>Buyer Dashboard</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
                Search and verify crop batch provenance
            </p>

            <div className="card">
                <div className="card-header">
                    <div>
                        <div className="card-title">🔍 Search Batch</div>
                        <div className="card-subtitle">Enter a batch ID to view its full history</div>
                    </div>
                </div>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', maxWidth: '500px' }}>
                    <input className="input" placeholder="Enter Batch ID (e.g. 1)"
                        value={batchId} onChange={e => setBatchId(e.target.value)} />
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? '⏳' : '🔍 Search'}
                    </button>
                </form>
            </div>

            {error && (
                <div className="card" style={{ borderLeft: '4px solid var(--danger)' }}>
                    <p style={{ color: 'var(--danger)' }}>❌ {error}</p>
                </div>
            )}

            {data && (
                <div className="fade-in">
                    <div className="card" style={{ borderLeft: '4px solid var(--success)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <div className="card-title">✅ Verified — Batch #{data.batch_id}</div>
                            <span className="badge badge-success">{data.status}</span>
                        </div>
                        <div className="grid-2">
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Crop</p>
                                <p style={{ fontWeight: 600 }}>{data.crop_type}</p>
                            </div>
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Quantity</p>
                                <p style={{ fontWeight: 600 }}>{data.quantity} {data.unit}</p>
                            </div>
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Location</p>
                                <p style={{ fontWeight: 600 }}>{data.location || '—'}</p>
                            </div>
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Created</p>
                                <p style={{ fontWeight: 600 }}>{new Date(data.created_at).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>

                    {data.events && data.events.length > 0 && (
                        <div className="card">
                            <div className="card-title" style={{ marginBottom: '16px' }}>📍 Event Timeline</div>
                            <div className="timeline">
                                {data.events.map((event, i) => (
                                    <div key={i} className="timeline-item">
                                        <div className="timeline-dot"></div>
                                        <div className="timeline-content">
                                            <div className="timeline-date">{new Date(event.timestamp).toLocaleString()}</div>
                                            <div className="timeline-title">{event.type}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default DashboardBuyer;
