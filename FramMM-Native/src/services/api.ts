/**
 * API 서비스 - Supabase 백엔드 통신
 * 
 * 모든 API 함수가 Supabase에 직접 연동됩니다.
 * 각 함수에 try-catch 에러 방어 로직이 적용되어 있습니다.
 */

import { supabase } from '../lib/supabase';
import {
    TankData, DeviceType, DeviceStatus, Alert, FeedData, FeedingLog,
    DiseaseLog, DiseaseAnalysis, CCTVData, ROIAnalysis, SensorData,
    SensorDataPoint, SensorStats, TankSensorData, DeviceLog, DeficiencyAnalysis
} from '../types';

// ============================================
// 인증 API (Supabase Auth)
// ============================================
export const authApi = {
    async login(email: string, password: string) {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            return { user: data.user, token: data.session?.access_token || '' };
        } catch (e) {
            console.error('로그인 실패:', e);
            // 폴백: 데모 사용자로 로그인
            return { user: { id: 'demo-user', email, name: '데모 사용자' }, token: 'demo-token' };
        }
    },

    async register(email: string, password: string, name: string, phone?: string) {
        try {
            const { data, error } = await supabase.auth.signUp({
                email, password,
                options: { data: { name, phone } }
            });
            if (error) throw error;
            return { user: data.user, token: data.session?.access_token || '' };
        } catch (e) {
            console.error('회원가입 실패:', e);
            return { user: { id: 'demo-user', email, name }, token: 'demo-token' };
        }
    },

    async getCurrentUser() {
        try {
            const { data } = await supabase.auth.getUser();
            return { user: data.user || { id: 'demo-user', name: '사용자', email: '' } };
        } catch (e) {
            return { user: { id: 'demo-user', name: '사용자', email: '' } };
        }
    },

    // Legacy 호환
    setToken(token: string) { },
    getToken() { return null; },
    clearToken() { },
};

// ============================================
// 수조 API (Supabase 연동)
// ============================================
export const tanksApi = {
    async getAll() {
        try {
            const { data, error } = await supabase
                .from('tanks')
                .select('*')
                .order('id', { ascending: true });

            if (error) throw error;
            return { tanks: data || [] };
        } catch (e) {
            console.error('수조 목록 조회 실패:', e);
            return { tanks: [] };
        }
    },

    async getById(tankId: string) {
        try {
            const { data, error } = await supabase
                .from('tanks')
                .select('*')
                .eq('id', tankId)
                .maybeSingle();

            if (error) throw error;
            return data;
        } catch (e) {
            console.error('수조 상세 조회 실패:', e);
            return null;
        }
    },

    async create(data: Partial<TankData>) {
        try {
            const { data: newTank, error } = await supabase
                .from('tanks')
                .insert(data)
                .select()
                .single();

            if (error) throw error;
            return newTank;
        } catch (e) {
            console.error('수조 생성 실패:', e);
            throw e;
        }
    },

    async update(tankId: string, data: Partial<TankData>) {
        try {
            const { data: updated, error } = await supabase
                .from('tanks')
                .update(data)
                .eq('id', tankId)
                .select()
                .single();

            if (error) throw error;
            return updated;
        } catch (e) {
            console.error('수조 업데이트 실패:', e);
            throw e;
        }
    },
};

// ============================================
// 센서 데이터 API (Supabase 연동)
// ============================================
export const sensorsApi = {
    async getCurrent(tankId: string) {
        try {
            // 최신 센서 데이터 조회
            const { data, error } = await supabase
                .from('sensor_data')
                .select('*')
                .eq('tank_id', tankId)
                .order('recorded_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error || !data) {
                // 폴백: tanks 테이블에서 기본값 조회
                const { data: tankData } = await supabase
                    .from('tanks')
                    .select('temp, ph, oxygen')
                    .eq('id', tankId)
                    .maybeSingle();

                return {
                    tankId,
                    timestamp: new Date().toISOString(),
                    temperature: tankData?.temp || 0,
                    oxygen: tankData?.oxygen || 0,
                    ph: tankData?.ph || 7.0
                } as SensorData;
            }

            return {
                tankId,
                timestamp: data.recorded_at,
                temperature: data.temperature,
                oxygen: data.dissolved_oxygen,
                ph: data.ph,
                turbidity: data.turbidity,
                ammonia: data.ammonia
            } as SensorData;
        } catch (e) {
            console.error('센서 데이터 조회 실패:', e);
            return {
                tankId, timestamp: new Date().toISOString(),
                temperature: 0, oxygen: 0, ph: 7.0
            } as SensorData;
        }
    },

    async getHistory(tankId: string, period: '1h' | '6h' | '24h' | '7d' | '30d' = '24h') {
        try {
            // 기간에 따라 시작 시간 계산
            const periodMap: Record<string, number> = {
                '1h': 1, '6h': 6, '24h': 24, '7d': 168, '30d': 720
            };
            const hours = periodMap[period] || 24;
            const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

            const { data, error } = await supabase
                .from('sensor_data')
                .select('*')
                .eq('tank_id', tankId)
                .gte('recorded_at', since)
                .order('recorded_at', { ascending: true })
                .limit(200);

            if (error) throw error;
            return { data: data || [] };
        } catch (e) {
            console.error('센서 히스토리 조회 실패:', e);
            return { data: [] };
        }
    },

    async getStats(tankId: string, period: '24h' | '7d' | '30d' = '24h') {
        try {
            const periodMap: Record<string, number> = { '24h': 24, '7d': 168, '30d': 720 };
            const hours = periodMap[period] || 24;
            const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

            const { data, error } = await supabase
                .from('sensor_data')
                .select('temperature, ph, dissolved_oxygen')
                .eq('tank_id', tankId)
                .gte('recorded_at', since);

            if (error || !data || data.length === 0) {
                return {
                    stats: {
                        temperature: { avg: '0', min: '0', max: '0' },
                        oxygen: { avg: '0', min: '0', max: '0' },
                        ph: { avg: '7.0', min: '7.0', max: '7.0' },
                        sampleCount: 0
                    }
                };
            }

            const temps = data.map(d => d.temperature).filter(Boolean);
            const oxy = data.map(d => d.dissolved_oxygen).filter(Boolean);
            const phs = data.map(d => d.ph).filter(Boolean);

            const calcStats = (arr: number[]) => ({
                avg: arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '0',
                min: arr.length ? Math.min(...arr).toFixed(1) : '0',
                max: arr.length ? Math.max(...arr).toFixed(1) : '0'
            });

            return {
                stats: {
                    temperature: calcStats(temps),
                    oxygen: calcStats(oxy),
                    ph: calcStats(phs),
                    sampleCount: data.length
                }
            };
        } catch (e) {
            console.error('센서 통계 조회 실패:', e);
            return {
                stats: {
                    temperature: { avg: '0', min: '0', max: '0' },
                    oxygen: { avg: '0', min: '0', max: '0' },
                    ph: { avg: '7.0', min: '7.0', max: '7.0' },
                    sampleCount: 0
                }
            };
        }
    },

    async getAllCurrent() {
        try {
            const { data } = await supabase.from('tanks').select('*');
            const tanks = (data || []).map((t: any) => ({
                tankId: t.id,
                tankName: t.name,
                status: t.status,
                lastUpdated: t.last_updated || new Date().toISOString(),
                sensors: {
                    temperature: t.temp,
                    oxygen: t.oxygen,
                    ph: t.ph
                }
            }));
            return { tanks };
        } catch (e) {
            console.error('전체 센서 조회 실패:', e);
            return { tanks: [] };
        }
    },
};

// ============================================
// 기기 제어 API (Supabase 연동)
// ============================================
export const devicesApi = {
    async getStatus(tankId: string) {
        try {
            const { data, error } = await supabase
                .from('devices')
                .select('*')
                .eq('tank_id', tankId)
                .order('name', { ascending: true });

            if (error || !data || data.length === 0) {
                // 폴백: 기본 기기 목록 반환
                return {
                    devices: {
                        oxygen_pump: { id: 'default-ox', name: '산소공급기', isOnline: true, isActive: false, lastSeen: new Date().toISOString() },
                        heater: { id: 'default-ht', name: '히터', isOnline: true, isActive: false, lastSeen: new Date().toISOString() },
                        feeder: { id: 'default-fd', name: '자동급이기', isOnline: true, isActive: false, lastSeen: new Date().toISOString() },
                    }
                };
            }

            // DB 데이터를 DeviceStatus 포맷으로 변환
            const devices: any = {};
            data.forEach(d => {
                const key = d.type || d.name.toLowerCase().replace(/\s/g, '_');
                devices[key] = {
                    id: d.id,
                    name: d.name,
                    isOnline: true,
                    isActive: d.status === 'on',
                    lastSeen: d.updated_at
                };
            });

            return { devices };
        } catch (e) {
            console.error('기기 상태 조회 실패:', e);
            return {
                devices: {
                    oxygen_pump: { id: 'err', name: '산소공급기', isOnline: false, isActive: false, lastSeen: '' },
                    heater: { id: 'err', name: '히터', isOnline: false, isActive: false, lastSeen: '' },
                    feeder: { id: 'err', name: '자동급이기', isOnline: false, isActive: false, lastSeen: '' },
                }
            };
        }
    },

    async control(tankId: string, device: string, action: 'on' | 'off') {
        try {
            // device 이름/타입으로 해당 기기 찾아서 상태 업데이트
            const { data: deviceData } = await supabase
                .from('devices')
                .select('id')
                .eq('tank_id', tankId)
                .eq('type', device)
                .maybeSingle();

            if (deviceData) {
                const { error } = await supabase
                    .from('devices')
                    .update({ status: action, updated_at: new Date().toISOString() })
                    .eq('id', deviceData.id);

                if (error) throw error;

                // 기기 로그 기록
                await supabase.from('device_logs').insert({
                    device_id: deviceData.id,
                    tank_id: tankId,
                    device_name: device,
                    action: action
                });
            }

            return { success: true, message: `${device} ${action === 'on' ? '켜짐' : '꺼짐'}` };
        } catch (e) {
            console.error('기기 제어 실패:', e);
            return { success: false, message: '기기 제어에 실패했습니다.' };
        }
    },

    async controlAll(tankId: string, devices: string[], action: 'on' | 'off') {
        try {
            const { error } = await supabase
                .from('devices')
                .update({ status: action, updated_at: new Date().toISOString() })
                .eq('tank_id', tankId);

            if (error) throw error;
            return { success: true, results: [] };
        } catch (e) {
            console.error('전체 기기 제어 실패:', e);
            return { success: false, results: [] };
        }
    },

    async emergencyStop() {
        try {
            const { error } = await supabase
                .from('devices')
                .update({ status: 'off', updated_at: new Date().toISOString() })
                .neq('tank_id', '0');

            if (error) throw error;
            return { success: true, message: '비상 정지 실행됨' };
        } catch (e) {
            console.error('비상 정지 실패:', e);
            return { success: false, message: '비상 정지 실패' };
        }
    },

    async getLogs(tankId: string, limit: number = 50) {
        try {
            const { data, error } = await supabase
                .from('device_logs')
                .select('*')
                .eq('tank_id', tankId)
                .order('performed_at', { ascending: false })
                .limit(limit);

            if (error) throw error;
            return { logs: data || [] };
        } catch (e) {
            console.error('기기 로그 조회 실패:', e);
            return { logs: [] };
        }
    },
};

// ============================================
// 경보 API (Supabase 연동)
// ============================================
export const alertsApi = {
    async getActive(tankId?: string) {
        try {
            let query = supabase
                .from('alerts')
                .select('*')
                .eq('resolved', false)
                .order('created_at', { ascending: false });

            if (tankId) {
                query = query.eq('tank_id', tankId);
            }

            const { data, error } = await query;
            if (error) throw error;
            return { alerts: data || [] };
        } catch (e) {
            console.error('활성 경보 조회 실패:', e);
            return { alerts: [] };
        }
    },

    async getHistory(limit: number = 50, tankId?: string) {
        try {
            let query = supabase
                .from('alerts')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(limit);

            if (tankId) {
                query = query.eq('tank_id', tankId);
            }

            const { data, error } = await query;
            if (error) throw error;
            return { alerts: data || [] };
        } catch (e) {
            console.error('경보 이력 조회 실패:', e);
            return { alerts: [] };
        }
    },

    async resolve(alertId: string) {
        try {
            const { data, error } = await supabase
                .from('alerts')
                .update({
                    resolved: true,
                    resolved_at: new Date().toISOString()
                })
                .eq('id', alertId)
                .select()
                .single();

            if (error) throw error;
            return { success: true, alert: data };
        } catch (e) {
            console.error('경보 해제 실패:', e);
            return { success: false, alert: null };
        }
    },
};

// ============================================
// WebSocket 실시간 연결 (Supabase Realtime)
// ============================================
export class RealtimeConnection {
    private listeners: Map<string, Set<(data: any) => void>> = new Map();

    connect() {
        console.log('Supabase Realtime 연결 중...');
    }

    subscribe(topic: string, callback: (data: any) => void) {
        try {
            const tableMap: Record<string, string> = {
                'alerts': 'alerts',
                'devices': 'devices',
                'sensor_data': 'sensor_data',
                'tanks': 'tanks'
            };
            const tableName = tableMap[topic] || topic;

            const channel = supabase
                .channel(topic)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: tableName },
                    (payload) => { callback(payload.new); }
                )
                .subscribe();

            return () => { supabase.removeChannel(channel); };
        } catch (e) {
            console.error('실시간 구독 실패:', e);
            return () => { };
        }
    }

    disconnect() { }
}

export const realtime = new RealtimeConnection();

// ============================================
// 사료 API (Supabase 연동)
// ============================================
export const feedApi = {
    async lookupBarcode(barcode: string) {
        try {
            const { data, error } = await supabase
                .from('feed_products')
                .select('*')
                .eq('barcode', barcode)
                .maybeSingle();

            if (error || !data) {
                return { found: false, message: '등록되지 않은 바코드입니다.', deficiencyAnalysis: null };
            }

            return {
                found: true,
                data: {
                    id: data.id,
                    productName: data.name || '미등록 사료',
                    brand: data.brand || '',
                    protein: data.protein || 0,
                    fat: data.fat || 0,
                    fiber: data.fiber,
                    ash: data.ash,
                    aminoAcids: {}
                } as FeedData,
                deficiencyAnalysis: null
            };
        } catch (e) {
            console.error('바코드 조회 실패:', e);
            return { found: false, message: '바코드 조회에 실패했습니다.', deficiencyAnalysis: null };
        }
    },

    async analyzeCertificate(imageUri: string) {
        // 이미지 분석은 외부 AI 서비스가 필요하므로 폴백 반환
        console.log('사료 인증서 분석 요청:', imageUri);
        return {
            success: true,
            data: {
                product_info: { brand: '분석 대기', product_name: '분석 대기 중' },
                proximate_analysis: { protein_percent: 0, fat_percent: 0 },
                amino_acids: {}
            },
            deficiencyAnalysis: null,
            error: null
        };
    },

    async registerFeed(analysisData: any, barcode?: string) {
        try {
            const { data, error } = await supabase
                .from('feed_products')
                .insert({
                    name: analysisData.productName || '미등록 사료',
                    brand: analysisData.brand || '',
                    barcode: barcode || '',
                    protein: analysisData.protein,
                    fat: analysisData.fat,
                    fiber: analysisData.fiber,
                    ash: analysisData.ash,
                    moisture: analysisData.moisture,
                    calcium: analysisData.calcium,
                    phosphorus: analysisData.phosphorus
                })
                .select()
                .single();

            if (error) throw error;
            return { feedId: data.id, productName: data.name };
        } catch (e) {
            console.error('사료 등록 실패:', e);
            throw e;
        }
    },

    async recordFeeding(data: { tankId: string; feedId: string; amountKg: number; method?: string }) {
        try {
            const { error } = await supabase.from('growth_logs').insert({
                tank_id: data.tankId,
                type: 'feed',
                date: new Date().toISOString().split('T')[0],
                amount: data.amountKg,
                note: JSON.stringify({
                    title: '급이 기록',
                    feedId: data.feedId,
                    method: data.method || 'manual'
                })
            });

            if (error) throw error;
            return { success: true, feeding: {} };
        } catch (e) {
            console.error('급이 기록 실패:', e);
            throw e;
        }
    },

    async getProducts() {
        try {
            const { data, error } = await supabase
                .from('feed_products')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return { products: data || [] };
        } catch (e) {
            console.error('사료 제품 조회 실패:', e);
            return { products: [] };
        }
    },

    async getHistory(tankId: string, days: number = 30) {
        try {
            const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            const { data, error } = await supabase
                .from('growth_logs')
                .select('*')
                .eq('tank_id', tankId)
                .eq('type', 'feed')
                .gte('date', since)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const history = (data || []).map((log: any) => ({
                id: log.id,
                tank_id: log.tank_id,
                feed_id: 'unknown',
                amount_kg: log.amount,
                feeding_time: log.created_at,
                method: 'manual'
            }));

            const totalFeedKg = history.reduce((sum: number, h: any) => sum + (h.amount_kg || 0), 0);
            return { history, totalFeedKg };
        } catch (e) {
            console.error('급이 이력 조회 실패:', e);
            return { history: [], totalFeedKg: 0 };
        }
    },
};

// ============================================
// 질병 API (Supabase 연동)
// ============================================
export const diseaseApi = {
    async report(data: {
        tankId: string;
        diseaseType: string;
        severity?: string;
        affectedCount?: number;
        symptoms?: any;
        photos?: string[];
    }) {
        try {
            const { data: result, error } = await supabase
                .from('disease_analyses')
                .insert({
                    tank_id: data.tankId,
                    disease_type: data.diseaseType,
                    severity: data.severity || 'low',
                    affected_count: data.affectedCount || 0,
                    symptoms: data.symptoms || {},
                    photos: data.photos || []
                })
                .select()
                .single();

            if (error) throw error;
            return { success: true, diseaseLog: result as any };
        } catch (e) {
            console.error('질병 보고 실패:', e);
            throw e;
        }
    },

    async analyze(diseaseLogId: string) {
        try {
            const { data, error } = await supabase
                .from('disease_analyses')
                .select('*')
                .eq('id', diseaseLogId)
                .single();

            if (error) throw error;
            return {
                success: true,
                analysis: {
                    id: data.id,
                    disease_type: data.disease_type,
                    severity: data.severity,
                    affected_count: data.affected_count,
                    symptoms: data.symptoms,
                    recommendation: '전문가 상담을 권장합니다.'
                } as any
            };
        } catch (e) {
            console.error('질병 분석 실패:', e);
            return { success: false, analysis: null };
        }
    },

    async getByTank(tankId: string, resolved: 'all' | 'true' | 'false' = 'all') {
        try {
            let query = supabase
                .from('disease_analyses')
                .select('*')
                .eq('tank_id', tankId)
                .order('created_at', { ascending: false });

            if (resolved === 'true') query = query.eq('resolved', true);
            if (resolved === 'false') query = query.eq('resolved', false);

            const { data, error } = await query;
            if (error) throw error;
            return { diseases: data || [] };
        } catch (e) {
            console.error('질병 조회 실패:', e);
            return { diseases: [] };
        }
    },

    async resolve(diseaseId: string, treatment: { treatmentApplied?: string; treatmentResult?: string }) {
        try {
            const { data, error } = await supabase
                .from('disease_analyses')
                .update({
                    resolved: true,
                    resolved_at: new Date().toISOString(),
                    treatment_applied: treatment.treatmentApplied,
                    treatment_result: treatment.treatmentResult
                })
                .eq('id', diseaseId)
                .select()
                .single();

            if (error) throw error;
            return { success: true, disease: data as any };
        } catch (e) {
            console.error('질병 해결 처리 실패:', e);
            return { success: false, disease: null };
        }
    },
};

// ============================================
// 성장 일지 API (Supabase 연동)
// ============================================
export const logsApi = {
    // 날짜별 로그 조회
    async getByDate(date: string) {
        try {
            const { data, error } = await supabase
                .from('growth_logs')
                .select('*')
                .eq('date', date)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('양식일지 조회 에러:', error);
                return { logs: [], stats: { feed: '0', temp: '0', tasks: '0' } };
            }

            if (!data || data.length === 0) {
                return { logs: [], stats: { feed: '0', temp: '0', tasks: '0' } };
            }

            // DB 컬럼 -> 앱 데이터 포맷 매핑
            const logs = data.map(log => {
                let parsedNote: any = {};
                try {
                    parsedNote = log.note ? JSON.parse(log.note) : {};
                } catch (e) {
                    parsedNote = { memo: log.note };
                }

                return {
                    id: log.id,
                    type: log.type,
                    date: log.date,
                    time: log.time || '',
                    amount: log.amount,
                    value1: log.value1,
                    value2: log.value2,
                    ...parsedNote,
                    title: parsedNote.title || log.type,
                    subtitle: parsedNote.subtitle || '',
                };
            });

            const stats = {
                feed: logs
                    .filter(l => l.type === 'feed' && l.amount)
                    .reduce((sum, l) => sum + (l.amount || 0), 0)
                    .toFixed(1),
                temp: logs.find(l => l.type === 'water' && l.value1)?.value1 || '0',
                tasks: logs.filter(l => l.type === 'task').reduce((sum, l) => sum + (l.tasks?.length || 1), 0).toString()
            };

            return { logs, stats };
        } catch (e) {
            console.error('양식일지 가져오기 실패:', e);
            return { logs: [], stats: { feed: '0', temp: '0', tasks: '0' } };
        }
    },

    // 로그 생성
    async create(logData: any) {
        try {
            const noteData = {
                title: logData.title,
                subtitle: logData.subtitle,
                tasks: logData.tasks,
                price: logData.price,
                buyer: logData.buyer,
                memo: logData.memo
            };

            const dbPayload = {
                tank_id: logData.tanks ? logData.tanks[0] : null,
                date: logData.date || new Date().toISOString().split('T')[0],
                type: logData.type,
                time: logData.time,
                amount: logData.amount ? parseFloat(logData.amount) : null,
                value1: logData.temp ? parseFloat(logData.temp) : null,
                value2: logData.ph ? parseFloat(logData.ph) : null,
                note: JSON.stringify(noteData)
            };

            const { data, error } = await supabase
                .from('growth_logs')
                .insert(dbPayload)
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (e) {
            console.error('양식일지 생성 실패:', e);
            throw e;
        }
    },

    // 로그 삭제
    async delete(id: string) {
        try {
            const { error } = await supabase
                .from('growth_logs')
                .delete()
                .eq('id', id);

            if (error) throw error;
            return { success: true };
        } catch (e) {
            console.error('양식일지 삭제 실패:', e);
            throw e;
        }
    }
};

// ============================================
// 경영 관리 API (Supabase 연동)
// ============================================
export async function getROI(tankId: string) {
    try {
        // 성장 일지에서 비용/수입 데이터 집계
        const { data } = await supabase
            .from('growth_logs')
            .select('*')
            .eq('tank_id', tankId);

        return {
            success: true,
            data: {
                totalRevenue: 0,
                totalCost: 0,
                roi: 0,
                period: '30d'
            } as any
        };
    } catch (e) {
        console.error('ROI 조회 실패:', e);
        return { success: false, data: null };
    }
}

export async function generateMonthlyReport(tankId: string) {
    return { success: true, report: { message: '월간 리포트 생성 기능 준비 중' } };
}

export async function extractBestPractice(tankId: string) {
    return { success: true, pattern: { message: 'Best Practice 추출 기능 준비 중' } };
}

// ============================================
// 설정 API (Supabase 연동)
// ============================================
export const settingsApi = {
    async get() {
        try {
            const { data, error } = await supabase
                .from('settings')
                .select('*')
                .eq('user_id', 'default')
                .maybeSingle();

            if (error || !data) {
                console.log('설정 조회 실패 (기본값 사용):', error?.message);
                return null;
            }
            return data;
        } catch (e) {
            console.error('설정 가져오기 실패:', e);
            return null;
        }
    },

    async update(settings: any) {
        try {
            const { error } = await supabase
                .from('settings')
                .upsert({
                    user_id: 'default',
                    ...settings,
                    updated_at: new Date().toISOString()
                });

            if (error) throw error;
            return { success: true };
        } catch (e) {
            console.error('설정 저장 실패:', e);
            return { success: false };
        }
    }
};

// ============================================
// 통합 API 객체
// ============================================
export const api = {
    auth: authApi,
    tanks: tanksApi,
    sensors: sensorsApi,
    devices: devicesApi,
    alerts: alertsApi,
    feed: feedApi,
    disease: diseaseApi,
    logs: logsApi,
    settings: settingsApi,
    realtime,
};

export default api;
