import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, getMe } from '../api';

function Login({ onLogin }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const tokenData = await login(username, password);
            const userInfo = await getMe(tokenData.access_token);
            const userData = {
                ...userInfo,
                token: tokenData.access_token,
            };
            onLogin(userData);

            // Route based on role
            if (userInfo.role === 'admin') navigate('/admin');
            else if (userInfo.role === 'farmer') navigate('/farmer');
            else if (userInfo.role === 'buyer') navigate('/buyer');
            else navigate('/farmer');
        } catch (err) {
            setError(err.response?.data?.detail || 'Login failed. Check credentials.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fade-in" style={{ maxWidth: '420px', margin: '60px auto' }}>
            <div className="card" style={{ padding: '36px' }}>
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    <div style={{
                        width: '56px', height: '56px', margin: '0 auto 16px',
                        background: 'var(--gradient-primary)', borderRadius: 'var(--radius-md)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.5rem'
                    }}>🌾</div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Welcome Back</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
                        Sign in to CropTrace
                    </p>
                </div>

                {error && (
                    <div style={{
                        background: 'var(--danger-bg)', border: '1px solid rgba(239,68,68,0.3)',
                        borderRadius: 'var(--radius-sm)', padding: '10px 14px',
                        color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '16px'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Username</label>
                        <input
                            type="text"
                            className="input"
                            placeholder="Enter your username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="input"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', marginTop: '8px' }}
                        disabled={loading}
                    >
                        {loading ? '⏳ Signing in...' : '🔐 Sign In'}
                    </button>
                </form>

                <div style={{
                    marginTop: '24px', padding: '14px', borderRadius: 'var(--radius-sm)',
                    background: 'rgba(59, 130, 246, 0.06)', border: '1px solid rgba(59, 130, 246, 0.12)',
                    fontSize: '0.8rem', color: 'var(--text-muted)'
                }}>
                    <strong style={{ color: 'var(--text-secondary)' }}>Demo Accounts:</strong>
                    <div style={{ marginTop: '6px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        <span>👨‍🌾 farmer / password</span>
                        <span>🛒 buyer / password</span>
                        <span>🔧 admin / password</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
