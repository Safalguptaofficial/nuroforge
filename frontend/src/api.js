import axios from 'axios';

const AUTH_API = 'http://localhost:8000';
const CROP_API = 'http://localhost:8002';
const AI_API = 'http://localhost:8003';
const INGESTION_API = 'http://localhost:8001';
const BLOCKCHAIN_API = 'http://localhost:8004';

// ── Auth ──────────────────────────────────────────────────────────────
export async function login(username, password) {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);
    const res = await axios.post(`${AUTH_API}/token`, params);
    return res.data;
}

export async function getMe(token) {
    const res = await axios.get(`${AUTH_API}/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
}

export async function getUsers(token) {
    const res = await axios.get(`${AUTH_API}/users`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
}

// ── Batches ───────────────────────────────────────────────────────────
export async function createBatch(data) {
    const res = await axios.post(`${CROP_API}/batches`, data);
    return res.data;
}

export async function getBatches() {
    const res = await axios.get(`${CROP_API}/batches`);
    return res.data;
}

export async function getBatch(id) {
    const res = await axios.get(`${CROP_API}/batches/${id}`);
    return res.data;
}

export async function addBatchEvent(batchId, eventData) {
    const res = await axios.post(`${CROP_API}/batches/${batchId}/event`, eventData);
    return res.data;
}

export async function verifyBatch(batchId) {
    const res = await axios.get(`${CROP_API}/verify/${batchId}`);
    return res.data;
}

// ── Sensor Readings ───────────────────────────────────────────────────
export async function getReadings(deviceUid, limit = 50) {
    const params = new URLSearchParams();
    if (deviceUid) params.append('device_uid', deviceUid);
    params.append('limit', limit);
    const res = await axios.get(`${INGESTION_API}/readings?${params}`);
    return res.data;
}

export async function getReadingsCount() {
    const res = await axios.get(`${INGESTION_API}/readings/count`);
    return res.data;
}

export async function getAnomalies() {
    const res = await axios.get(`${INGESTION_API}/anomalies`);
    return res.data;
}

export async function getDevices() {
    const res = await axios.get(`${INGESTION_API}/devices`);
    return res.data;
}

// ── AI ────────────────────────────────────────────────────────────────
export async function predictPrice(data) {
    const res = await axios.post(`${AI_API}/predict_price`, data);
    return res.data;
}

export async function calculateQuality(data) {
    const res = await axios.post(`${AI_API}/quality_score`, data);
    return res.data;
}

// ── Blockchain ────────────────────────────────────────────────────────
export async function getBlockchainStatus() {
    const res = await axios.get(`${BLOCKCHAIN_API}/status`);
    return res.data;
}
