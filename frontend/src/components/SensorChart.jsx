import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { getReadings, getReadingsCount } from '../api';

function SensorChart() {
    const [readings, setReadings] = useState([]);
    const [count, setCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const [data, countData] = await Promise.all([
                getReadings(null, 30),
                getReadingsCount(),
            ]);
            // Reverse to show oldest first (API returns desc)
            setReadings(data.reverse().map(r => ({
                ...r,
                time: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                temperature: r.temperature != null ? parseFloat(r.temperature.toFixed(1)) : null,
                humidity: r.humidity != null ? parseFloat(r.humidity.toFixed(1)) : null,
                soil_moisture: r.soil_moisture != null ? parseFloat(r.soil_moisture.toFixed(0)) : null,
            })));
            setCount(countData.total_readings);
        } catch (e) {
            console.error('Failed to fetch readings:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000); // Refresh every 10s
        return () => clearInterval(interval);
    }, []);

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        return (
            <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: '0.8rem',
            }}>
                <div style={{ fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}>{label}</div>
                {payload.map((p, i) => (
                    <div key={i} style={{ color: p.color, marginBottom: '2px' }}>
                        {p.name}: <strong>{p.value}</strong>
                    </div>
                ))}
            </div>
        );
    };

    if (loading) return <div className="card"><p className="loading-pulse">Loading sensor data...</p></div>;
    if (readings.length === 0) return (
        <div className="card">
            <div className="card-header">
                <div>
                    <div className="card-title">📡 IoT Sensor Data</div>
                    <div className="card-subtitle">No readings yet. Run the IoT simulator to see live data.</div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="card">
            <div className="card-header">
                <div>
                    <div className="card-title">📡 Real-Time Sensor Data</div>
                    <div className="card-subtitle">{count} total readings • Auto-refreshes every 10s</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={fetchData}>🔄 Refresh</button>
            </div>

            <div className="grid-2" style={{ gap: '24px' }}>
                {/* Temperature & Humidity */}
                <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                        🌡️ Temperature & 💧 Humidity
                    </h4>
                    <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={readings}>
                            <defs>
                                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                            <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="temperature" name="Temp (°C)"
                                stroke="#ef4444" fill="url(#tempGrad)" strokeWidth={2} dot={false} />
                            <Area type="monotone" dataKey="humidity" name="Humidity (%)"
                                stroke="#3b82f6" fill="url(#humGrad)" strokeWidth={2} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Soil Moisture */}
                <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                        🌱 Soil Moisture
                    </h4>
                    <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={readings}>
                            <defs>
                                <linearGradient id="soilGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                            <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="soil_moisture" name="Soil Moisture"
                                stroke="#10b981" fill="url(#soilGrad)" strokeWidth={2} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}

export default SensorChart;
