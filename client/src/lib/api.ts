import axios from 'axios';
import type { Aircraft, AircraftInput, AircraftModel, Alert, Cell, ClosingStatus, MaintenanceRecord, ManagedUser, ModelInput, RouteMap, RoutePlan, TrendPoint } from '../types/fleet';
import type { Role } from '../types/auth';

async function models(): Promise<AircraftModel[]> {
    const res = await axios.get('/api/models');
    return res.data;
}

async function createModel(model: ModelInput): Promise<AircraftModel> {
    const res = await axios.post('/api/models', model);
    return res.data;
}

async function deleteModel(id: number) {
    await axios.delete(`/api/models/${id}`);
}

async function aircraft(): Promise<Aircraft[]> {
    const res = await axios.get('/api/aircraft');
    return res.data;
}

async function saveAircraft(input: AircraftInput, id?: number): Promise<Aircraft> {
    const res = id ? await axios.put(`/api/aircraft/${id}`, input) : await axios.post('/api/aircraft', input);
    return res.data;
}

async function deleteAircraft(id: number) {
    await axios.delete(`/api/aircraft/${id}`);
}

async function maintenance(aircraftId: number): Promise<MaintenanceRecord[]> {
    const res = await axios.get(`/api/aircraft/${aircraftId}/maintenance`);
    return res.data;
}

async function alerts(): Promise<Alert[]> {
    const res = await axios.get('/api/alerts');
    return res.data;
}

async function takeAlert(id: number) {
    await axios.put(`/api/alerts/${id}/take`);
}

async function closeAlert(id: number, status: ClosingStatus, notes: string) {
    await axios.put(`/api/alerts/${id}/close`, { status, notes });
}

async function users(): Promise<ManagedUser[]> {
    const res = await axios.get('/api/users');
    return res.data;
}

async function updateUser(id: number, data: { role?: Role; active?: boolean }): Promise<ManagedUser> {
    const res = await axios.put(`/api/users/${id}`, data);
    return res.data;
}

async function wearTrend(): Promise<TrendPoint[]> {
    const res = await axios.get('/api/stats/wear-trend');
    return res.data;
}

async function routeMap(): Promise<RouteMap> {
    const res = await axios.get('/api/routes/map');
    return res.data;
}

async function planRoute(aircraftId: number, start: Cell, goal: Cell): Promise<RoutePlan> {
    const res = await axios.post('/api/routes/plan', { aircraftId, start, goal });
    return res.data;
}

export const api = {
    models, createModel, deleteModel,
    aircraft, saveAircraft, deleteAircraft, maintenance,
    alerts, takeAlert, closeAlert,
    users, updateUser,
    wearTrend,
    routeMap, planRoute,
};
