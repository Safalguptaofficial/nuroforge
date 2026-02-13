import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import Login from './components/Login';
import DashboardFarmer from './components/DashboardFarmer';
import DashboardBuyer from './components/DashboardBuyer';
import DashboardAdmin from './components/DashboardAdmin';
import VerifyPage from './components/VerifyPage';
import LandingPage from './LandingPage';

function NavBar({ user, onLogout }) {
    const location = useLocation();
    const isActive = (path) => location.pathname.startsWith(path) ? 'nav-link active' : 'nav-link';

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-brand">
                <div className="logo-icon">🌾</div>
                CropTrace
            </Link>

            <div className="navbar-links">
                <Link to="/verify" className={isActive('/verify')}>🔍 Verify</Link>

                {user && user.role === 'farmer' && (
                    <Link to="/farmer" className={isActive('/farmer')}>🌱 Dashboard</Link>
                )}
                {user && user.role === 'buyer' && (
                    <Link to="/buyer" className={isActive('/buyer')}>🛒 Dashboard</Link>
                )}
                {user && user.role === 'admin' && (
                    <>
                        <Link to="/admin" className={isActive('/admin')}>⚙️ Admin</Link>
                        <Link to="/farmer" className={isActive('/farmer')}>🌱 Farmer</Link>
                    </>
                )}

                {user ? (
                    <div className="nav-user">
                        <div className="nav-user-info">
                            <div className="name">{user.full_name || user.username}</div>
                            <div className="role">{user.role}</div>
                        </div>
                        <button className="btn btn-danger btn-sm" onClick={onLogout}>Logout</button>
                    </div>
                ) : (
                    <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>
                )}
            </div>
        </nav>
    );
}



function App() {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('croptrace_user');
        return saved ? JSON.parse(saved) : null;
    });

    const handleLogin = (userData) => {
        setUser(userData);
        localStorage.setItem('croptrace_user', JSON.stringify(userData));
    };

    const handleLogout = () => {
        setUser(null);
        localStorage.removeItem('croptrace_user');
    };

    return (
        <Router>
            <NavBar user={user} onLogout={handleLogout} />
            <div className="container">
                <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<Login onLogin={handleLogin} />} />
                    <Route path="/verify" element={<VerifyPage />} />
                    <Route path="/verify/:batchId" element={<VerifyPage />} />
                    <Route path="/farmer" element={
                        user ? <DashboardFarmer user={user} /> : <Navigate to="/login" />
                    } />
                    <Route path="/buyer" element={
                        user ? <DashboardBuyer /> : <Navigate to="/login" />
                    } />
                    <Route path="/admin" element={
                        user && user.role === 'admin' ? <DashboardAdmin user={user} /> : <Navigate to="/login" />
                    } />
                </Routes>
            </div>
        </Router>
    );
}

export default App;
