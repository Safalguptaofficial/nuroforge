import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { verifyBatch } from '../api';

function VerifyPage() {
    const { batchId: urlBatchId } = useParams();
    const [batchId, setBatchId] = useState(urlBatchId || '');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [scanning, setScanning] = useState(false);
    const scannerRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (urlBatchId) {
            handleVerify(urlBatchId);
        }
    }, [urlBatchId]);

    const handleVerify = async (id) => {
        const verifyId = id || batchId;
        if (!verifyId) return;
        setLoading(true);
        setError('');
        setData(null);

        try {
            const result = await verifyBatch(verifyId);
            setData(result);
        } catch (e) {
            setError(e.response?.data?.detail || `Batch #${verifyId} not found`);
        } finally {
            setLoading(false);
        }
    };

    const startScanner = async () => {
        setScanning(true);
        try {
            const { Html5Qrcode } = await import('html5-qrcode');
            const scanner = new Html5Qrcode('qr-reader');
            scannerRef.current = scanner;
            await scanner.start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 250, height: 250 } },
                (decodedText) => {
                    // Extract batch ID from URL or raw text
                    const match = decodedText.match(/verify\/(\d+)/);
                    const id = match ? match[1] : decodedText;
                    stopScanner();
                    setBatchId(id);
                    navigate(`/verify/${id}`);
                },
                () => { } // ignore errors
            );
        } catch (e) {
            setError('Camera access denied or not available');
            setScanning(false);
        }
    };

    const stopScanner = () => {
        if (scannerRef.current) {
            scannerRef.current.stop().catch(() => { });
            scannerRef.current = null;
        }
        setScanning(false);
    };

    const statusColor = {
        planted: 'badge-info',
        harvested: 'badge-success',
        processing: 'badge-warning',
        in_transit: 'badge-info',
        delivered: 'badge-success',
    };

    return (
        <div className="fade-in" style={{ maxWidth: '700px', margin: '0 auto' }}>
            <div className="verify-hero">
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '8px' }}>
                    🔍 Verify Product Authenticity
                </h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
                    Scan QR code or enter batch ID to trace your food's journey
                </p>
            </div>

            {/* Input / Scanner */}
            {!data && (
                <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
                    <form onSubmit={(e) => { e.preventDefault(); handleVerify(); }}
                        style={{ maxWidth: '360px', margin: '0 auto' }}>
                        <div className="form-group">
                            <input className="input" placeholder="Enter Batch ID (e.g. 1)"
                                value={batchId} onChange={e => setBatchId(e.target.value)}
                                style={{ textAlign: 'center', fontSize: '1.1rem' }} />
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                                {loading ? '⏳ Verifying...' : '🔍 Verify'}
                            </button>
                            <button type="button" className="btn btn-ghost"
                                onClick={scanning ? stopScanner : startScanner}>
                                {scanning ? '⏹️ Stop' : '📷 Scan QR'}
                            </button>
                        </div>
                    </form>

                    {scanning && (
                        <div style={{ marginTop: '20px' }}>
                            <div id="qr-reader" className="qr-scanner-container"></div>
                        </div>
                    )}

                    {error && (
                        <div style={{
                            marginTop: '20px', padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                            background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)',
                        }}>
                            {error}
                        </div>
                    )}
                </div>
            )}

            {/* Results */}
            {data && (
                <div className="fade-in">
                    <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                        <div className="verify-badge valid">✅ Verified Authentic</div>
                    </div>

                    <button className="btn btn-ghost btn-sm" style={{ marginBottom: '16px' }}
                        onClick={() => { setData(null); setBatchId(''); setError(''); navigate('/verify'); }}>
                        ← Verify Another
                    </button>

                    {/* Product Info */}
                    <div className="card" style={{ borderLeft: '4px solid var(--success)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <div className="card-title">🌾 Batch #{data.batch_id}</div>
                            <span className={`badge ${statusColor[data.status] || 'badge-default'}`}>
                                {data.status}
                            </span>
                        </div>

                        <div className="grid-2">
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Crop Type</p>
                                <p style={{ fontWeight: 600, fontSize: '1.1rem' }}>{data.crop_type}</p>
                            </div>
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Quantity</p>
                                <p style={{ fontWeight: 600, fontSize: '1.1rem' }}>{data.quantity} {data.unit}</p>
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

                        {data.blockchain_tx_hash && (
                            <div style={{
                                marginTop: '16px', padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                                background: 'var(--info-bg)', border: '1px solid rgba(6, 182, 212, 0.2)',
                                fontSize: '0.8rem',
                            }}>
                                ⛓️ Blockchain TX: <code style={{ color: 'var(--info)' }}>{data.blockchain_tx_hash}</code>
                            </div>
                        )}
                    </div>

                    {/* Journey Timeline */}
                    {data.events && data.events.length > 0 && (
                        <div className="card">
                            <div className="card-title" style={{ marginBottom: '20px' }}>📍 Journey Timeline</div>
                            <div className="timeline">
                                {data.events.map((event, i) => (
                                    <div key={i} className="timeline-item">
                                        <div className="timeline-dot" style={{
                                            background: i === data.events.length - 1 ? 'var(--success)' : 'var(--accent)',
                                        }}></div>
                                        <div className="timeline-content">
                                            <div className="timeline-date">
                                                {new Date(event.timestamp).toLocaleString()}
                                            </div>
                                            <div className="timeline-title">{event.type}</div>
                                            {event.data && Object.keys(event.data).length > 0 && (
                                                <div className="timeline-desc">
                                                    {Object.entries(event.data).map(([k, v]) => (
                                                        <span key={k} style={{ marginRight: '12px' }}>
                                                            {k}: <strong>{typeof v === 'number' ? v.toFixed(1) : String(v)}</strong>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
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

export default VerifyPage;
