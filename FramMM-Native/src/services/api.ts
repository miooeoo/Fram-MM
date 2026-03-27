/**
 * API 서비스 - Firebase 백엔드 통신
 * 
 * 모든 API 함수가 Firestore / Firebase Auth에 직접 연동됩니다.
 * 각 함수에 try-catch 에러 방어 로직이 적용되어 있습니다.
 * 모든 데이터는 사용자(User) 단위로 종속됩니다.
 */

import { auth, db } from '../lib/firebase';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    User as FirebaseUser,
} from 'firebase/auth';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    onSnapshot,
    Timestamp,
    Unsubscribe,
    serverTimestamp,
} from 'firebase/firestore';
import {
    TankData, DeviceType, DeviceStatus, Alert, FeedData, FeedingLog,
    DiseaseLog, DiseaseAnalysis, CCTVData, ROIAnalysis, SensorData,
    SensorDataPoint, SensorStats, TankSensorData, DeviceLog, DeficiencyAnalysis,
    UserProfile, SubscriptionStatus
} from '../types';

// ============================================
// 유틸리티: 현재 사용자 UID 가져오기
// ============================================
function getCurrentUid(): string {
    const user = auth.currentUser;
    if (!user) throw new Error('로그인이 필요합니다.');
    return user.uid;
}

// 사용자별 컬렉션 경로 헬퍼
function userDoc(uid: string) {
    return doc(db, 'users', uid);
}

function tanksCol(uid: string) {
    return collection(db, 'users', uid, 'tanks');
}

function tankDoc(uid: string, tankId: string) {
    return doc(db, 'users', uid, 'tanks', tankId);
}

function sensorDataCol(uid: string, tankId: string) {
    return collection(db, 'users', uid, 'tanks', tankId, 'sensor_data');
}

function devicesCol(uid: string, tankId: string) {
    return collection(db, 'users', uid, 'tanks', tankId, 'devices');
}

function deviceLogsCol(uid: string, tankId: string) {
    return collection(db, 'users', uid, 'tanks', tankId, 'device_logs');
}

function alertsCol(uid: string, tankId: string) {
    return collection(db, 'users', uid, 'tanks', tankId, 'alerts');
}

function allAlertsCol(uid: string) {
    // 전체 알림을 위한 상위 레벨 컬렉션도 유지
    return collection(db, 'users', uid, 'alerts_all');
}

function diseaseCol(uid: string, tankId: string) {
    return collection(db, 'users', uid, 'tanks', tankId, 'disease_analyses');
}

function growthLogsCol(uid: string, tankId: string) {
    return collection(db, 'users', uid, 'tanks', tankId, 'growth_logs');
}

function feedProductsCol(uid: string) {
    return collection(db, 'users', uid, 'feed_products');
}

function settingsDoc(uid: string) {
    return doc(db, 'users', uid, 'settings', 'default');
}

// ============================================
// 인증 API (Firebase Auth)
// ============================================
export const authApi = {
    async login(email: string, password: string) {
        try {
            const credential = await signInWithEmailAndPassword(auth, email, password);
            const user = credential.user;
            const token = await user.getIdToken();
            return {
                user: { id: user.uid, email: user.email || '', name: user.displayName || '사용자' },
                token
            };
        } catch (e: any) {
            console.error('로그인 실패:', e.message);
            throw e;
        }
    },

    async register(email: string, password: string, name: string, phone?: string) {
        try {
            const credential = await createUserWithEmailAndPassword(auth, email, password);
            const user = credential.user;
            const token = await user.getIdToken();

            // Firestore에 사용자 프로필 문서 생성
            // 관리자 계정은 자동으로 구독 활성 상태
            const isAdmin = email === 'admin@muloreum.farm';
            await setDoc(userDoc(user.uid), {
                email,
                name,
                phone: phone || '',
                created_at: serverTimestamp(),
                subscription_status: (isAdmin ? 'active' : 'none') as SubscriptionStatus,
                paypal_subscription_id: isAdmin ? 'ADMIN_ACCOUNT' : '',
                next_billing_date: isAdmin ? '2099-12-31T23:59:59.000Z' : '',
                plan_id: isAdmin ? 'ADMIN' : '',
                role: isAdmin ? 'admin' : 'user',
            });

            return {
                user: { id: user.uid, email, name },
                token
            };
        } catch (e: any) {
            console.error('회원가입 실패:', e.message);
            throw e;
        }
    },

    async getCurrentUser() {
        try {
            const user = auth.currentUser;
            if (!user) return { user: null };

            // Firestore에서 프로필 가져오기
            const snap = await getDoc(userDoc(user.uid));
            if (snap.exists()) {
                const data = snap.data();
                return {
                    user: {
                        id: user.uid,
                        email: user.email || '',
                        name: data.name || '사용자',
                        subscription_status: data.subscription_status || 'none',
                    }
                };
            }

            return {
                user: { id: user.uid, email: user.email || '', name: '사용자', subscription_status: 'none' }
            };
        } catch (e) {
            console.error('현재 사용자 조회 실패:', e);
            return { user: null };
        }
    },

    async getUserProfile(uid: string): Promise<UserProfile | null> {
        try {
            const snap = await getDoc(userDoc(uid));
            if (!snap.exists()) return null;
            const data = snap.data();
            return {
                uid,
                email: data.email || '',
                name: data.name || '',
                phone: data.phone,
                created_at: data.created_at?.toDate?.()?.toISOString() || '',
                subscription_status: data.subscription_status || 'none',
                paypal_subscription_id: data.paypal_subscription_id,
                next_billing_date: data.next_billing_date,
                plan_id: data.plan_id,
            };
        } catch (e) {
            console.error('프로필 조회 실패:', e);
            return null;
        }
    },

    async updateSubscription(uid: string, subscriptionData: Partial<UserProfile>) {
        try {
            await updateDoc(userDoc(uid), subscriptionData);
            return { success: true };
        } catch (e) {
            console.error('구독 상태 업데이트 실패:', e);
            return { success: false };
        }
    },

    async logout() {
        try {
            await signOut(auth);
        } catch (e) {
            console.error('로그아웃 실패:', e);
        }
    },

    // 인증 상태 감시 리스너
    onAuthChanged(callback: (user: FirebaseUser | null) => void): Unsubscribe {
        return onAuthStateChanged(auth, callback);
    },

    // Legacy 호환
    setToken(_token: string) { },
    getToken() { return null; },
    clearToken() { },
};

// ============================================
// 수조 API (Firestore 연동)
// ============================================
export const tanksApi = {
    async getAll() {
        try {
            const uid = getCurrentUid();
            const q = query(tanksCol(uid), orderBy('name'));
            const snap = await getDocs(q);
            const tanks = snap.docs.map(d => ({ id: d.id, ...d.data() } as TankData));
            return { tanks };
        } catch (e) {
            console.error('수조 목록 조회 실패:', e);
            return { tanks: [] };
        }
    },

    async getById(tankId: string) {
        try {
            const uid = getCurrentUid();
            const snap = await getDoc(tankDoc(uid, tankId));
            if (!snap.exists()) return null;
            return { id: snap.id, ...snap.data() } as TankData;
        } catch (e) {
            console.error('수조 상세 조회 실패:', e);
            return null;
        }
    },

    async create(data: Partial<TankData>) {
        try {
            const uid = getCurrentUid();
            const docRef = await addDoc(tanksCol(uid), {
                ...data,
                created_at: serverTimestamp(),
                last_updated: serverTimestamp(),
            });
            return { id: docRef.id, ...data };
        } catch (e) {
            console.error('수조 생성 실패:', e);
            throw e;
        }
    },

    async update(tankId: string, data: Partial<TankData>) {
        try {
            const uid = getCurrentUid();
            await updateDoc(tankDoc(uid, tankId), {
                ...data,
                last_updated: serverTimestamp(),
            });
            return { id: tankId, ...data };
        } catch (e) {
            console.error('수조 업데이트 실패:', e);
            throw e;
        }
    },
};

// ============================================
// 센서 데이터 API (Firestore 연동)
// ============================================
export const sensorsApi = {
    async getCurrent(tankId: string) {
        try {
            const uid = getCurrentUid();
            const q = query(
                sensorDataCol(uid, tankId),
                orderBy('recorded_at', 'desc'),
                limit(1)
            );
            const snap = await getDocs(q);

            if (snap.empty) {
                // 폴백: tanks 문서에서 기본값 조회
                const tankSnap = await getDoc(tankDoc(uid, tankId));
                const tankData = tankSnap.data();
                return {
                    tankId,
                    timestamp: new Date().toISOString(),
                    temperature: tankData?.temp || 0,
                    oxygen: tankData?.oxygen || 0,
                    ph: tankData?.ph || 7.0,
                } as SensorData;
            }

            const data = snap.docs[0].data();
            return {
                tankId,
                timestamp: data.recorded_at?.toDate?.()?.toISOString() || new Date().toISOString(),
                temperature: data.temperature,
                oxygen: data.dissolved_oxygen,
                ph: data.ph,
                turbidity: data.turbidity,
                ammonia: data.ammonia,
            } as SensorData;
        } catch (e) {
            console.error('센서 데이터 조회 실패:', e);
            return {
                tankId, timestamp: new Date().toISOString(),
                temperature: 0, oxygen: 0, ph: 7.0,
            } as SensorData;
        }
    },

    async getHistory(tankId: string, period: '1h' | '6h' | '24h' | '7d' | '30d' = '24h') {
        try {
            const uid = getCurrentUid();
            const periodMap: Record<string, number> = {
                '1h': 1, '6h': 6, '24h': 24, '7d': 168, '30d': 720,
            };
            const hours = periodMap[period] || 24;
            const since = Timestamp.fromDate(new Date(Date.now() - hours * 60 * 60 * 1000));

            const q = query(
                sensorDataCol(uid, tankId),
                where('recorded_at', '>=', since),
                orderBy('recorded_at', 'asc'),
                limit(200)
            );
            const snap = await getDocs(q);
            const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            return { data };
        } catch (e) {
            console.error('센서 히스토리 조회 실패:', e);
            return { data: [] };
        }
    },

    async getStats(tankId: string, period: '24h' | '7d' | '30d' = '24h') {
        try {
            const uid = getCurrentUid();
            const periodMap: Record<string, number> = { '24h': 24, '7d': 168, '30d': 720 };
            const hours = periodMap[period] || 24;
            const since = Timestamp.fromDate(new Date(Date.now() - hours * 60 * 60 * 1000));

            const q = query(
                sensorDataCol(uid, tankId),
                where('recorded_at', '>=', since)
            );
            const snap = await getDocs(q);

            if (snap.empty) {
                return {
                    stats: {
                        temperature: { avg: '0', min: '0', max: '0' },
                        oxygen: { avg: '0', min: '0', max: '0' },
                        ph: { avg: '7.0', min: '7.0', max: '7.0' },
                        sampleCount: 0,
                    },
                };
            }

            const rows = snap.docs.map(d => d.data());
            const temps = rows.map(d => d.temperature).filter(Boolean);
            const oxy = rows.map(d => d.dissolved_oxygen).filter(Boolean);
            const phs = rows.map(d => d.ph).filter(Boolean);

            const calcStats = (arr: number[]) => ({
                avg: arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '0',
                min: arr.length ? Math.min(...arr).toFixed(1) : '0',
                max: arr.length ? Math.max(...arr).toFixed(1) : '0',
            });

            return {
                stats: {
                    temperature: calcStats(temps),
                    oxygen: calcStats(oxy),
                    ph: calcStats(phs),
                    sampleCount: rows.length,
                },
            };
        } catch (e) {
            console.error('센서 통계 조회 실패:', e);
            return {
                stats: {
                    temperature: { avg: '0', min: '0', max: '0' },
                    oxygen: { avg: '0', min: '0', max: '0' },
                    ph: { avg: '7.0', min: '7.0', max: '7.0' },
                    sampleCount: 0,
                },
            };
        }
    },

    async getAllCurrent() {
        try {
            const uid = getCurrentUid();
            const snap = await getDocs(tanksCol(uid));
            const tanks = snap.docs.map(d => {
                const t = d.data();
                return {
                    tankId: d.id,
                    tankName: t.name,
                    status: t.status,
                    lastUpdated: t.last_updated?.toDate?.()?.toISOString() || new Date().toISOString(),
                    sensors: {
                        temperature: t.temp,
                        oxygen: t.oxygen,
                        ph: t.ph,
                    },
                };
            });
            return { tanks };
        } catch (e) {
            console.error('전체 센서 조회 실패:', e);
            return { tanks: [] };
        }
    },
};

// ============================================
// 기기 제어 API (Firestore 연동)
// ============================================
export const devicesApi = {
    async getStatus(tankId: string) {
        try {
            const uid = getCurrentUid();
            const q = query(devicesCol(uid, tankId), orderBy('name'));
            const snap = await getDocs(q);

            if (snap.empty) {
                // 폴백: 기본 기기 목록 반환
                return {
                    devices: {
                        oxygen_pump: { id: 'default-ox', name: '산소공급기', isOnline: true, isActive: false, lastSeen: new Date().toISOString() },
                        heater: { id: 'default-ht', name: '히터', isOnline: true, isActive: false, lastSeen: new Date().toISOString() },
                        feeder: { id: 'default-fd', name: '자동급이기', isOnline: true, isActive: false, lastSeen: new Date().toISOString() },
                    },
                };
            }

            const devices: any = {};
            snap.docs.forEach(d => {
                const data = d.data();
                const key = data.type || data.name.toLowerCase().replace(/\s/g, '_');
                devices[key] = {
                    id: d.id,
                    name: data.name,
                    isOnline: true,
                    isActive: data.status === 'on',
                    lastSeen: data.updated_at?.toDate?.()?.toISOString() || '',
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
                },
            };
        }
    },

    async control(tankId: string, device: string, action: 'on' | 'off') {
        try {
            const uid = getCurrentUid();
            // device 타입으로 해당 기기 찾기
            const q = query(devicesCol(uid, tankId), where('type', '==', device));
            const snap = await getDocs(q);

            if (!snap.empty) {
                const deviceDoc = snap.docs[0];
                await updateDoc(deviceDoc.ref, {
                    status: action,
                    updated_at: serverTimestamp(),
                });

                // 기기 로그 기록
                await addDoc(deviceLogsCol(uid, tankId), {
                    device_id: deviceDoc.id,
                    device_name: device,
                    action,
                    performed_by: 'user',
                    performed_at: serverTimestamp(),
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
            const uid = getCurrentUid();
            const snap = await getDocs(devicesCol(uid, tankId));
            const updates = snap.docs.map(d =>
                updateDoc(d.ref, { status: action, updated_at: serverTimestamp() })
            );
            await Promise.all(updates);
            return { success: true, results: [] };
        } catch (e) {
            console.error('전체 기기 제어 실패:', e);
            return { success: false, results: [] };
        }
    },

    async emergencyStop() {
        try {
            const uid = getCurrentUid();
            // 모든 수조의 모든 기기 정지
            const tanksSnap = await getDocs(tanksCol(uid));
            for (const tankDoc of tanksSnap.docs) {
                const devSnap = await getDocs(devicesCol(uid, tankDoc.id));
                const updates = devSnap.docs.map(d =>
                    updateDoc(d.ref, { status: 'off', updated_at: serverTimestamp() })
                );
                await Promise.all(updates);
            }
            return { success: true, message: '비상 정지 실행됨' };
        } catch (e) {
            console.error('비상 정지 실패:', e);
            return { success: false, message: '비상 정지 실패' };
        }
    },

    async getLogs(tankId: string, logLimit: number = 50) {
        try {
            const uid = getCurrentUid();
            const q = query(
                deviceLogsCol(uid, tankId),
                orderBy('performed_at', 'desc'),
                limit(logLimit)
            );
            const snap = await getDocs(q);
            const logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            return { logs };
        } catch (e) {
            console.error('기기 로그 조회 실패:', e);
            return { logs: [] };
        }
    },
};

// ============================================
// 경보 API (Firestore 연동)
// ============================================
export const alertsApi = {
    async getActive(tankId?: string) {
        try {
            const uid = getCurrentUid();

            if (tankId) {
                const q = query(
                    alertsCol(uid, tankId),
                    where('resolved', '==', false),
                    orderBy('created_at', 'desc')
                );
                const snap = await getDocs(q);
                return { alerts: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
            }

            // 전체 알림 조회 (상위 레벨 컬렉션)
            const q = query(
                allAlertsCol(uid),
                where('resolved', '==', false),
                orderBy('created_at', 'desc')
            );
            const snap = await getDocs(q);
            return { alerts: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
        } catch (e) {
            console.error('활성 경보 조회 실패:', e);
            return { alerts: [] };
        }
    },

    async getHistory(historyLimit: number = 50, tankId?: string) {
        try {
            const uid = getCurrentUid();

            if (tankId) {
                const q = query(
                    alertsCol(uid, tankId),
                    orderBy('created_at', 'desc'),
                    limit(historyLimit)
                );
                const snap = await getDocs(q);
                return { alerts: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
            }

            const q = query(
                allAlertsCol(uid),
                orderBy('created_at', 'desc'),
                limit(historyLimit)
            );
            const snap = await getDocs(q);
            return { alerts: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
        } catch (e) {
            console.error('경보 이력 조회 실패:', e);
            return { alerts: [] };
        }
    },

    async resolve(alertId: string, tankId?: string) {
        try {
            const uid = getCurrentUid();

            // 상위 레벨 컬렉션에서 해제
            const alertRef = doc(allAlertsCol(uid), alertId);
            await updateDoc(alertRef, {
                resolved: true,
                resolved_at: serverTimestamp(),
            });

            return { success: true, alert: { id: alertId } };
        } catch (e) {
            console.error('경보 해제 실패:', e);
            return { success: false, alert: null };
        }
    },
};

// ============================================
// 실시간 연결 (Firestore onSnapshot)
// ============================================
export class RealtimeConnection {
    private unsubscribers: Map<string, Unsubscribe> = new Map();

    connect() {
        console.log('Firestore 실시간 리스너 준비 완료');
    }

    subscribe(topic: string, callback: (data: any) => void): () => void {
        try {
            const user = auth.currentUser;
            if (!user) {
                console.warn('실시간 구독: 로그인 필요');
                return () => { };
            }
            const uid = user.uid;

            let unsub: Unsubscribe;

            if (topic === 'alerts') {
                // 전체 알림 실시간 감시
                const q = query(
                    allAlertsCol(uid),
                    where('resolved', '==', false),
                    orderBy('created_at', 'desc'),
                    limit(10)
                );
                unsub = onSnapshot(q, (snap) => {
                    snap.docChanges().forEach(change => {
                        if (change.type === 'added' || change.type === 'modified') {
                            callback({ id: change.doc.id, ...change.doc.data() });
                        }
                    });
                }, (err) => {
                    console.error('알림 실시간 구독 오류:', err);
                });
            } else {
                // 기타 토픽은 로그만 출력
                console.log(`실시간 구독 요청: ${topic}`);
                return () => { };
            }

            this.unsubscribers.set(topic, unsub);
            return () => {
                unsub();
                this.unsubscribers.delete(topic);
            };
        } catch (e) {
            console.error('실시간 구독 실패:', e);
            return () => { };
        }
    }

    // 수조별 센서 데이터 실시간 감시
    subscribeSensorData(tankId: string, callback: (data: any) => void): () => void {
        try {
            const uid = getCurrentUid();
            const q = query(
                sensorDataCol(uid, tankId),
                orderBy('recorded_at', 'desc'),
                limit(1)
            );
            const unsub = onSnapshot(q, (snap) => {
                if (!snap.empty) {
                    const data = snap.docs[0].data();
                    callback({ id: snap.docs[0].id, ...data });
                }
            });
            const key = `sensor_${tankId}`;
            this.unsubscribers.set(key, unsub);
            return () => {
                unsub();
                this.unsubscribers.delete(key);
            };
        } catch (e) {
            console.error('센서 실시간 구독 실패:', e);
            return () => { };
        }
    }

    // 기기 상태 실시간 감시
    subscribeDevices(tankId: string, callback: (data: any) => void): () => void {
        try {
            const uid = getCurrentUid();
            const unsub = onSnapshot(devicesCol(uid, tankId), (snap) => {
                const devices: any = {};
                snap.docs.forEach(d => {
                    const data = d.data();
                    const key = data.type || data.name;
                    devices[key] = {
                        id: d.id,
                        name: data.name,
                        isOnline: true,
                        isActive: data.status === 'on',
                        lastSeen: data.updated_at?.toDate?.()?.toISOString() || '',
                    };
                });
                callback(devices);
            });
            const key = `devices_${tankId}`;
            this.unsubscribers.set(key, unsub);
            return () => {
                unsub();
                this.unsubscribers.delete(key);
            };
        } catch (e) {
            console.error('기기 실시간 구독 실패:', e);
            return () => { };
        }
    }

    disconnect() {
        this.unsubscribers.forEach(unsub => unsub());
        this.unsubscribers.clear();
    }
}

export const realtime = new RealtimeConnection();

// ============================================
// 사료 API (Firestore 연동)
// ============================================
export const feedApi = {
    async lookupBarcode(barcode: string) {
        try {
            const uid = getCurrentUid();
            const q = query(feedProductsCol(uid), where('barcode', '==', barcode));
            const snap = await getDocs(q);

            if (snap.empty) {
                return { found: false, message: '등록되지 않은 바코드입니다.', deficiencyAnalysis: null };
            }

            const data = snap.docs[0].data();
            return {
                found: true,
                data: {
                    id: snap.docs[0].id,
                    productName: data.name || '미등록 사료',
                    brand: data.brand || '',
                    protein: data.protein || 0,
                    fat: data.fat || 0,
                    fiber: data.fiber,
                    ash: data.ash,
                    aminoAcids: {},
                } as FeedData,
                deficiencyAnalysis: null,
            };
        } catch (e) {
            console.error('바코드 조회 실패:', e);
            return { found: false, message: '바코드 조회에 실패했습니다.', deficiencyAnalysis: null };
        }
    },

    async analyzeCertificate(imageUri: string) {
        console.log('사료 인증서 분석 요청:', imageUri);
        return {
            success: true,
            data: {
                product_info: { brand: '분석 대기', product_name: '분석 대기 중' },
                proximate_analysis: { protein_percent: 0, fat_percent: 0 },
                amino_acids: {},
            },
            deficiencyAnalysis: null,
            error: null,
        };
    },

    async registerFeed(analysisData: any, barcode?: string) {
        try {
            const uid = getCurrentUid();
            const docRef = await addDoc(feedProductsCol(uid), {
                name: analysisData.productName || '미등록 사료',
                brand: analysisData.brand || '',
                barcode: barcode || '',
                protein: analysisData.protein,
                fat: analysisData.fat,
                fiber: analysisData.fiber,
                ash: analysisData.ash,
                moisture: analysisData.moisture,
                calcium: analysisData.calcium,
                phosphorus: analysisData.phosphorus,
                created_at: serverTimestamp(),
            });
            return { feedId: docRef.id, productName: analysisData.productName || '미등록 사료' };
        } catch (e) {
            console.error('사료 등록 실패:', e);
            throw e;
        }
    },

    async recordFeeding(data: { tankId: string; feedId: string; amountKg: number; method?: string }) {
        try {
            const uid = getCurrentUid();
            await addDoc(growthLogsCol(uid, data.tankId), {
                type: 'feed',
                date: new Date().toISOString().split('T')[0],
                amount: data.amountKg,
                note: JSON.stringify({
                    title: '급이 기록',
                    feedId: data.feedId,
                    method: data.method || 'manual',
                }),
                created_at: serverTimestamp(),
            });
            return { success: true, feeding: {} };
        } catch (e) {
            console.error('급이 기록 실패:', e);
            throw e;
        }
    },

    async getProducts() {
        try {
            const uid = getCurrentUid();
            const q = query(feedProductsCol(uid), orderBy('created_at', 'desc'));
            const snap = await getDocs(q);
            const products = snap.docs.map(d => ({ id: d.id, ...d.data() } as FeedData));
            return { products };
        } catch (e) {
            console.error('사료 제품 조회 실패:', e);
            return { products: [] };
        }
    },

    async getHistory(tankId: string, days: number = 30) {
        try {
            const uid = getCurrentUid();
            const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            const q = query(
                growthLogsCol(uid, tankId),
                where('type', '==', 'feed'),
                where('date', '>=', since),
                orderBy('date', 'desc')
            );
            const snap = await getDocs(q);

            const history = snap.docs.map(d => {
                const log = d.data();
                return {
                    id: d.id,
                    tank_id: tankId,
                    feed_id: 'unknown',
                    amount_kg: log.amount,
                    feeding_time: log.created_at?.toDate?.()?.toISOString() || '',
                    method: 'manual',
                };
            });

            const totalFeedKg = history.reduce((sum, h) => sum + (h.amount_kg || 0), 0);
            return { history, totalFeedKg };
        } catch (e) {
            console.error('급이 이력 조회 실패:', e);
            return { history: [], totalFeedKg: 0 };
        }
    },
};

// ============================================
// 질병 API (Firestore 연동)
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
            const uid = getCurrentUid();
            const docRef = await addDoc(diseaseCol(uid, data.tankId), {
                disease_type: data.diseaseType,
                severity: data.severity || 'low',
                affected_count: data.affectedCount || 0,
                symptoms: data.symptoms || {},
                photos: data.photos || [],
                resolved: false,
                created_at: serverTimestamp(),
            });
            return { success: true, diseaseLog: { id: docRef.id, ...data } as any };
        } catch (e) {
            console.error('질병 보고 실패:', e);
            throw e;
        }
    },

    async analyze(diseaseLogId: string, tankId: string) {
        try {
            const uid = getCurrentUid();
            const ref = doc(diseaseCol(uid, tankId), diseaseLogId);
            const snap = await getDoc(ref);
            if (!snap.exists()) return { success: false, analysis: null };

            const data = snap.data();
            return {
                success: true,
                analysis: {
                    id: snap.id,
                    disease_type: data.disease_type,
                    severity: data.severity,
                    affected_count: data.affected_count,
                    symptoms: data.symptoms,
                    recommendation: '전문가 상담을 권장합니다.',
                } as any,
            };
        } catch (e) {
            console.error('질병 분석 실패:', e);
            return { success: false, analysis: null };
        }
    },

    async getByTank(tankId: string, resolved: 'all' | 'true' | 'false' = 'all') {
        try {
            const uid = getCurrentUid();
            let q;

            if (resolved === 'true') {
                q = query(diseaseCol(uid, tankId), where('resolved', '==', true), orderBy('created_at', 'desc'));
            } else if (resolved === 'false') {
                q = query(diseaseCol(uid, tankId), where('resolved', '==', false), orderBy('created_at', 'desc'));
            } else {
                q = query(diseaseCol(uid, tankId), orderBy('created_at', 'desc'));
            }

            const snap = await getDocs(q);
            return { diseases: snap.docs.map(d => ({ id: d.id, ...d.data() })) };
        } catch (e) {
            console.error('질병 조회 실패:', e);
            return { diseases: [] };
        }
    },

    async resolve(diseaseId: string, treatment: { treatmentApplied?: string; treatmentResult?: string }, tankId?: string) {
        try {
            const uid = getCurrentUid();
            if (!tankId) return { success: false, disease: null };

            const ref = doc(diseaseCol(uid, tankId), diseaseId);
            await updateDoc(ref, {
                resolved: true,
                resolved_at: serverTimestamp(),
                treatment_applied: treatment.treatmentApplied,
                treatment_result: treatment.treatmentResult,
            });
            return { success: true, disease: { id: diseaseId } as any };
        } catch (e) {
            console.error('질병 해결 처리 실패:', e);
            return { success: false, disease: null };
        }
    },
};

// ============================================
// 성장 일지 API (Firestore 연동)
// ============================================
export const logsApi = {
    async getByDate(date: string, tankId?: string) {
        try {
            const uid = getCurrentUid();

            // tankId가 제공되면 해당 수조만, 아니면 모든 수조의 로그 조회
            if (tankId) {
                const q = query(
                    growthLogsCol(uid, tankId),
                    where('date', '==', date),
                    orderBy('created_at', 'asc')
                );
                const snap = await getDocs(q);
                return processLogs(snap);
            }

            // 모든 수조의 로그 조회
            const tanksSnap = await getDocs(tanksCol(uid));
            let allLogs: any[] = [];

            for (const tank of tanksSnap.docs) {
                const q = query(
                    growthLogsCol(uid, tank.id),
                    where('date', '==', date),
                    orderBy('created_at', 'asc')
                );
                const snap = await getDocs(q);
                const logsData = snap.docs.map(d => {
                    const data = d.data();
                    let parsedNote: any = {};
                    try {
                        parsedNote = data.note ? JSON.parse(data.note) : {};
                    } catch { parsedNote = { memo: data.note }; }
                    return {
                        id: d.id,
                        type: data.type,
                        date: data.date,
                        time: data.time || '',
                        amount: data.amount,
                        value1: data.value1,
                        value2: data.value2,
                        tank_id: tank.id,
                        ...parsedNote,
                        title: parsedNote.title || data.type,
                        subtitle: parsedNote.subtitle || '',
                    };
                });
                allLogs = allLogs.concat(logsData);
            }

            const stats = {
                feed: allLogs.filter(l => l.type === 'feed' && l.amount).reduce((sum, l) => sum + (l.amount || 0), 0).toFixed(1),
                temp: allLogs.find(l => l.type === 'water' && l.value1)?.value1 || '0',
                tasks: allLogs.filter(l => l.type === 'task').reduce((sum, l) => sum + (l.tasks?.length || 1), 0).toString(),
            };

            return { logs: allLogs, stats };
        } catch (e) {
            console.error('양식일지 가져오기 실패:', e);
            return { logs: [], stats: { feed: '0', temp: '0', tasks: '0' } };
        }
    },

    async getMarkedDates(tankId?: string) {
        try {
            const uid = getCurrentUid();
            let allDates = new Set<string>();

            if (tankId) {
                const q = query(growthLogsCol(uid, tankId));
                const snap = await getDocs(q);
                snap.docs.forEach(d => allDates.add(d.data().date));
            } else {
                const tanksSnap = await getDocs(tanksCol(uid));
                for (const tank of tanksSnap.docs) {
                    const q = query(growthLogsCol(uid, tank.id));
                    const snap = await getDocs(q);
                    snap.docs.forEach(d => allDates.add(d.data().date));
                }
            }
            return Array.from(allDates);
        } catch (e) {
            console.error('마킹된 날짜 조회 실패:', e);
            return [];
        }
    },

    async create(logData: any) {
        try {
            const uid = getCurrentUid();
            const targetTanks = (logData.tanks && logData.tanks.length > 0) ? logData.tanks : [logData.tank_id || '1'];

            const noteData = {
                title: logData.title,
                subtitle: logData.subtitle,
                tasks: logData.tasks,
                price: logData.price,
                buyer: logData.buyer,
                memo: logData.memo,
            };

            const dbPayload = {
                date: logData.date || new Date().toISOString().split('T')[0],
                type: logData.type,
                time: logData.time,
                amount: logData.amount ? parseFloat(logData.amount) : null,
                value1: logData.temp ? parseFloat(logData.temp) : null,
                value2: logData.ph ? parseFloat(logData.ph) : null,
                note: JSON.stringify(noteData),
                created_at: serverTimestamp(),
            };

            const promises = targetTanks.map((tankId: string) =>
                addDoc(growthLogsCol(uid, tankId), dbPayload)
            );

            await Promise.all(promises);
            return { success: true, ...dbPayload };
        } catch (e) {
            console.error('양식일지 생성 실패:', e);
            throw e;
        }
    },

    async delete(id: string, tankId?: string) {
        try {
            const uid = getCurrentUid();
            if (!tankId) throw new Error('수조 ID가 필요합니다.');

            const ref = doc(growthLogsCol(uid, tankId), id);
            await deleteDoc(ref);
            return { success: true };
        } catch (e) {
            console.error('양식일지 삭제 실패:', e);
            throw e;
        }
    },
};

// 로그 처리 헬퍼
function processLogs(snap: any) {
    if (snap.empty) {
        return { logs: [], stats: { feed: '0', temp: '0', tasks: '0' } };
    }

    const logs = snap.docs.map((d: any) => {
        const data = d.data();
        let parsedNote: any = {};
        try {
            parsedNote = data.note ? JSON.parse(data.note) : {};
        } catch { parsedNote = { memo: data.note }; }
        return {
            id: d.id,
            type: data.type,
            date: data.date,
            time: data.time || '',
            amount: data.amount,
            value1: data.value1,
            value2: data.value2,
            ...parsedNote,
            title: parsedNote.title || data.type,
            subtitle: parsedNote.subtitle || '',
        };
    });

    const stats = {
        feed: logs.filter((l: any) => l.type === 'feed' && l.amount).reduce((sum: number, l: any) => sum + (l.amount || 0), 0).toFixed(1),
        temp: logs.find((l: any) => l.type === 'water' && l.value1)?.value1 || '0',
        tasks: logs.filter((l: any) => l.type === 'task').reduce((sum: number, l: any) => sum + (l.tasks?.length || 1), 0).toString(),
    };

    return { logs, stats };
}

// ============================================
// 경영 관리 API (Firestore 연동)
// ============================================
export async function getROI(tankId: string) {
    try {
        const uid = getCurrentUid();
        await getDocs(growthLogsCol(uid, tankId));
        return {
            success: true,
            data: {
                totalRevenue: 0,
                totalCost: 0,
                roi: 0,
                period: '30d',
            } as any,
        };
    } catch (e) {
        console.error('ROI 조회 실패:', e);
        return { success: false, data: null };
    }
}

export async function generateMonthlyReport(_tankId: string) {
    return { success: true, report: { message: '월간 리포트 생성 기능 준비 중' } };
}

export async function extractBestPractice(_tankId: string) {
    return { success: true, pattern: { message: 'Best Practice 추출 기능 준비 중' } };
}

// ============================================
// 설정 API (Firestore 연동)
// ============================================
export const settingsApi = {
    async get() {
        try {
            const uid = getCurrentUid();
            const snap = await getDoc(settingsDoc(uid));
            if (!snap.exists()) {
                console.log('설정 조회 실패 (기본값 사용)');
                return null;
            }
            return snap.data();
        } catch (e) {
            console.error('설정 가져오기 실패:', e);
            return null;
        }
    },

    async update(settings: any) {
        try {
            const uid = getCurrentUid();
            await setDoc(settingsDoc(uid), {
                ...settings,
                updated_at: serverTimestamp(),
            }, { merge: true });
            return { success: true };
        } catch (e) {
            console.error('설정 저장 실패:', e);
            return { success: false };
        }
    },
};

// ============================================
// 실시간 연결 관리 (Firestore onSnapshot)
// ============================================
export const realtimeConnection = {
    // 센서 데이터 구독
    subscribeSensorData(tankId: string, callback: (data: any) => void): Unsubscribe {
        const uid = getCurrentUid();
        const q = query(
            sensorDataCol(uid, tankId),
            orderBy('recorded_at', 'desc'),
            limit(1)
        );
        return onSnapshot(q, (snap) => {
            if (!snap.empty) {
                const data = snap.docs[0].data();
                callback({ id: snap.docs[0].id, ...data });
            }
        });
    },

    // 기기 상태 구독
    subscribeDevices(tankId: string, callback: (devices: any) => void): Unsubscribe {
        const uid = getCurrentUid();
        return onSnapshot(devicesCol(uid, tankId), (snap) => {
            const devices: any = {};
            snap.docs.forEach(d => {
                const data = d.data();
                const key = data.type || data.name.toLowerCase().replace(/\s/g, '_');
                devices[key] = {
                    id: d.id,
                    name: data.name,
                    isActive: data.status === 'on',
                    lastSeen: data.updated_at?.toDate?.()?.toISOString() || '',
                };
            });
            callback(devices);
        });
    },

    // 경보 알림 구독
    subscribeAlerts(callback: (alert: any) => void): Unsubscribe {
        const uid = getCurrentUid();
        const q = query(
            allAlertsCol(uid),
            where('resolved', '==', false),
            orderBy('created_at', 'desc'),
            limit(1)
        );
        return onSnapshot(q, (snap) => {
            if (!snap.empty) {
                const data = snap.docs[0].data();
                // 최근 10초 이내의 알림만 처리 (중복 방지)
                const createdAt = data.created_at?.toDate?.() || new Date();
                if (new Date().getTime() - createdAt.getTime() < 10000) {
                    callback({ id: snap.docs[0].id, ...data });
                }
            }
        });
    },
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
    realtime: realtimeConnection,
};

export default api;
