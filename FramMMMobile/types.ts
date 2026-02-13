export interface TankData {
    id: string;
    name: string;
    type: string; // e.g., 'Broodstock', 'Fry'
    temp: number;
    ph: number;
    oxygen: number;
    status: 'normal' | 'warning' | 'critical';
    lastUpdated: string;
    imageUrl: string;
}

export interface ChartDataPoint {
    time: string;
    value: number;
}

export interface LogEntry {
    id: string;
    date: string;
    feedAmount: number;
    avgWeight: number;
}

export interface CCTVData {
    id: string;
    name: string;
    location: string;
    status: 'online' | 'offline';
    imageUrl: string;
}

export enum AppRoute {
    DASHBOARD = 'dashboard',
    DETAIL = 'detail',
    GROWTH_LOG = 'growth_log',
    CCTV = 'cctv',
}
