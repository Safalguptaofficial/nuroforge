import React, { useState, useEffect } from 'react';
import { getUsers, getReadingsCount, getAnomalies, getDevices, getBlockchainStatus } from '../api';
import SensorChart from './SensorChart';

function DashboardAdmin({ user }) {
    const [users, setUsers] = useState([]);
    const [readingCount, setReadingCount] = useState(0);
    const [anomalies, setAnomalies] = useState([]);
    const [devices, setDevices] = useState([]);
    const [blockchain, setBlockchain] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [usersData, countData, anomalyData, deviceData, bcData] = await Promise.allSettled([
                    getUsers(user.token),
                    getReadingsCount(),
                    getAnomalies(),
                    getDevices(),
                    getBlockchainStatus(),
                ]);
                if (usersData.status === 'fulfilled') setUsers(usersData.value);
                if (countData.status === 'fulfilled') setReadingCount(countData.value.total_readings);
                if (anomalyData.status === 'fulfilled') setAnomalies(anomalyData.value);
                if (deviceData.status === 'fulfilled') setDevices(deviceData.value);
                if (bcData.status === 'fulfilled') setBlockchain(bcData.value);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, [user.token]);

    const roleColor = (role) => {
        const map = { admin: 'badge-danger', farmer: 'badge-success', buyer: 'badge-info', transporter: 'badge-warning', authority: 'badge-default' };
        return map[role] || 'badge-default';
    };

    return (
        <div className="fade-in">
            <h2 style={{ marginBottom: '4px' }}>Admin Dashboard</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>System overview and management</p>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon blue">👥</div>
                    <div>
                        <div className="stat-value">{users.length}</div>
                        <div className="stat-label">Registered Users</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">📡</div>
                    <div>
                        <div className="stat-value">{readingCount}</div>
                        <div className="stat-label">Sensor Readings</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon amber">📟</div>
                    <div>
                        <div className="stat-value">{devices.length}</div>
                        <div className="stat-label">IoT Devices</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red">🚨</div>
                    <div>
                        <div className="stat-value">{anomalies.length}</div>
                        <div className="stat-label">Anomalies</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon cyan">⛓️</div>
                    <div>
                        <div className="stat-value">{blockchain?.latest_block ?? '—'}</div>
                        <div className="stat-label">Blockchain Block</div>
                    </div>
                </div>
            </div>

            {/* Blockchain Status */}
            {blockchain && (
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">⛓️ Blockchain Status</div>
                            <div className="card-subtitle">
                                {blockchain.connected
                                    ? <span style={{ color: 'var(--success)' }}>● Connected to {blockchain.blockchain_url}</span>
                                    : <span style={{ color: 'var(--danger)' }}>● Disconnected</span>
                                }
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                        <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: 'var(--radius-sm)' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Latest Block</div>
                            <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>{blockchain.latest_block}</div>
                        </div>
                        <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: 'var(--radius-sm)' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Deployer</div>
                            <div style={{ fontSize: '0.8rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                                {blockchain.deployer?.slice(0, 10)}...{blockchain.deployer?.slice(-8)}
                            </div>
                        </div>
                        <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: 'var(--radius-sm)' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CropSupplyChain</div>
                            <div style={{ fontSize: '0.8rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                                {blockchain.contracts?.CropSupplyChain
                                    ? `${blockchain.contracts.CropSupplyChain.slice(0, 10)}...`
                                    : <span style={{ color: 'var(--warning)' }}>Not connected</span>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Users Table */}
            <div className="card">
                <div className="card-header">
                    <div>
                        <div className="card-title">👥 Users</div>
                        <div className="card-subtitle">{users.length} registered user{users.length !== 1 ? 's' : ''}</div>
                    </div>
                </div>
                {loading ? <p className="loading-pulse">Loading...</p> : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr><th>ID</th><th>Username</th><th>Full Name</th><th>Role</th><th>Status</th><th>Joined</th></tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id}>
                                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>#{u.id}</td>
                                        <td>{u.username}</td>
                                        <td>{u.full_name || '—'}</td>
                                        <td><span className={`badge ${roleColor(u.role)}`}>{u.role}</span></td>
                                        <td>
                                            <span className={`badge ${u.disabled ? 'badge-danger' : 'badge-success'}`}>
                                                {u.disabled ? '🚫 Disabled' : '✅ Active'}
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.8rem' }}>
                                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Anomalies */}
            {anomalies.length > 0 && (
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">🚨 Recent Anomalies</div>
                            <div className="card-subtitle">{anomalies.length} anomal{anomalies.length === 1 ? 'y' : 'ies'} detected</div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {anomalies.slice(-10).reverse().map((a, i) => (
                            <div key={i} style={{
                                background: 'var(--danger-bg)', border: '1px solid rgba(239,68,68,0.2)',
                                borderRadius: 'var(--radius-sm)', padding: '12px 16px',
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                    <span style={{ fontWeight: 600, color: 'var(--danger)' }}>Device: {a.device_uid}</span>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.detected_at}</span>
                                </div>
                                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                    {a.anomalies.map((msg, j) => <li key={j}>{msg}</li>)}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Sensor Charts */}
            <SensorChart />
        </div>
    );
}

export default DashboardAdmin;
