import { TankData, ChartDataPoint, LogEntry, CCTVData } from './types';

export const MOCK_TANKS: TankData[] = [
    {
        id: '1',
        name: '수조 01',
        type: '친어 (Broodstock)',
        temp: 24.5,
        ph: 7.2,
        oxygen: 6.8,
        status: 'normal',
        lastUpdated: '2분 전',
        imageUrl: 'https://picsum.photos/id/16/800/600',
    },
    {
        id: '2',
        name: '수조 02',
        type: '치어 (Fry)',
        temp: 22.1,
        ph: 7.0,
        oxygen: 7.1,
        status: 'warning', // Simulated logic: maybe temp is low
        lastUpdated: '30초 전',
        imageUrl: 'https://picsum.photos/id/28/800/600',
    },
    {
        id: '3',
        name: '수조 03',
        type: '성어 (Adult)',
        temp: 25.0,
        ph: 7.1,
        oxygen: 3.2, // Critical low
        status: 'critical',
        lastUpdated: '방금',
        imageUrl: 'https://picsum.photos/id/34/800/600',
    }
];

// Generate 3 hours of data (every 30 mins)
export const OXYGEN_HISTORY: ChartDataPoint[] = [
    { time: '12:00', value: 7.2 },
    { time: '12:30', value: 7.4 },
    { time: '13:00', value: 6.9 },
    { time: '13:30', value: 7.1 },
    { time: '14:00', value: 6.5 },
    { time: '14:30', value: 5.8 }, // Dropping
    { time: '15:00', value: 7.4 }, // Recovered in some scenario, or current
];

export const GROWTH_LOGS: LogEntry[] = [
    { id: '1', date: '2023-10-20', feedAmount: 110, avgWeight: 420 },
    { id: '2', date: '2023-10-21', feedAmount: 115, avgWeight: 430 },
    { id: '3', date: '2023-10-22', feedAmount: 118, avgWeight: 438 },
    { id: '4', date: '2023-10-23', feedAmount: 120, avgWeight: 445 },
];

export const MOCK_CCTVS: CCTVData[] = [
    { id: 'cam1', name: 'CAM-01: 제1호지', location: 'A구역 (성어)', status: 'online', imageUrl: 'https://picsum.photos/id/452/800/450' },
    { id: 'cam2', name: 'CAM-02: 제2호지', location: 'B구역 (치어)', status: 'online', imageUrl: 'https://picsum.photos/id/453/800/450' },
    { id: 'cam3', name: 'CAM-03: 격리수조', location: 'C구역 (치료)', status: 'online', imageUrl: 'https://picsum.photos/id/454/800/450' },
    { id: 'cam4', name: 'CAM-04: 사료창고', location: 'D구역 (자재)', status: 'offline', imageUrl: 'https://picsum.photos/id/455/800/450' },
];
