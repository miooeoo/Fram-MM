import { TankData, ChartDataPoint, LogEntry, CCTVData } from './types';

// 백엔드 연결 없이 앱을 실행하기 위한 데모 모드 플래그
export const USE_DEMO_MODE = true;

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
        status: 'warning',
        lastUpdated: '30초 전',
        imageUrl: 'https://picsum.photos/id/28/800/600',
    },
    {
        id: '3',
        name: '수조 03',
        type: '성어 (Adult)',
        temp: 25.0,
        ph: 7.1,
        oxygen: 3.2,
        status: 'critical',
        lastUpdated: '방금',
        imageUrl: 'https://picsum.photos/id/34/800/600',
    }
];

export const OXYGEN_HISTORY: ChartDataPoint[] = [
    { time: '12:00', value: 7.2 },
    { time: '12:30', value: 7.4 },
    { time: '13:00', value: 6.9 },
    { time: '13:30', value: 7.1 },
    { time: '14:00', value: 6.5 },
    { time: '14:30', value: 5.8 },
    { time: '15:00', value: 7.4 },
];

export const GROWTH_LOGS: LogEntry[] = [
    { id: '1', date: '2023-10-20', feedAmount: 110, avgWeight: 420 },
    { id: '2', date: '2023-10-21', feedAmount: 115, avgWeight: 430 },
    { id: '3', date: '2023-10-22', feedAmount: 118, avgWeight: 438 },
    { id: '4', date: '2023-10-23', feedAmount: 120, avgWeight: 445 },
];

export const MOCK_CCTVS: CCTVData[] = [
    { id: 'cam1', name: 'CAM-01: 제1호지', location: 'A구역 (성어)', status: 'online', imageUrl: 'https://images.unsplash.com/photo-1522069169874-c58ec4b76be5?q=80&w=800&auto=format&fit=crop' },
    { id: 'cam2', name: 'CAM-02: 제2호지', location: 'B구역 (치어)', status: 'online', imageUrl: 'https://images.unsplash.com/photo-1535591273668-578e31182c4f?q=80&w=800&auto=format&fit=crop' },
    { id: 'cam3', name: 'CAM-03: 격리수조', location: 'C구역 (치료)', status: 'online', imageUrl: 'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?q=80&w=800&auto=format&fit=crop' },
    { id: 'cam4', name: 'CAM-04: 사료창고', location: 'D구역 (자재)', status: 'offline', imageUrl: 'https://images.unsplash.com/photo-1621451537084-482c73073a0f?q=80&w=800&auto=format&fit=crop' },
];
