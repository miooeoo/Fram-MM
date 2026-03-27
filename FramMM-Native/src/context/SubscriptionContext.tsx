/**
 * 구독 관리 Context
 * 
 * PayPal 구독 상태를 전역 관리하고,
 * Firestore에서 구독 상태를 실시간 감시합니다.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { auth, db } from '../lib/firebase';
import { doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { api } from '../services/api';
import { SubscriptionStatus, UserProfile } from '../types';

// ============================================
// PayPal 설정 (⚠️ 실제 값으로 교체 필요)
// ============================================
export const PAYPAL_CONFIG = {
    // Sandbox URL (프로덕션 시 'https://www.paypal.com'으로 변경)
    baseUrl: 'https://www.sandbox.paypal.com',
    // PayPal에서 생성한 구독 플랜 ID
    planId: 'YOUR_PAYPAL_PLAN_ID',
    // 월 구독 가격 (표시용)
    monthlyPrice: '$9.99',
    monthlyPriceKRW: '₩12,900',
    // 플랜 이름
    planName: '물오름팜 프리미엄',
};

// ============================================
// 타입 정의
// ============================================
interface SubscriptionContextType {
    // 상태
    user: FirebaseUser | null;
    userProfile: UserProfile | null;
    subscriptionStatus: SubscriptionStatus;
    isSubscribed: boolean;
    isLoading: boolean;
    isAuthLoading: boolean;

    // 액션
    checkSubscription: () => Promise<boolean>;
    activateSubscription: (paypalSubscriptionId: string) => Promise<void>;
    cancelSubscription: () => Promise<void>;
    refreshProfile: () => Promise<void>;
    logout: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

// ============================================
// Provider
// ============================================
export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus>('none');
    const [isLoading, setIsLoading] = useState(false);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    // 관리자 이메일 목록 (Firestore 없이도 즉시 구독 활성화)
    const ADMIN_EMAILS = ['admin@muloreum.farm'];

    const isSubscribed = subscriptionStatus === 'active';

    // 인증 상태 감시
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (firebaseUser) => {
            setUser(firebaseUser);
            if (!firebaseUser) {
                setUserProfile(null);
                setSubscriptionStatus('none');
            } else if (firebaseUser.email && ADMIN_EMAILS.includes(firebaseUser.email)) {
                // 관리자 계정은 Firestore 없이도 즉시 구독 활성화
                setSubscriptionStatus('active');
                setUserProfile({
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    name: '관리자',
                    subscription_status: 'active',
                    created_at: new Date().toISOString(),
                    paypal_subscription_id: 'ADMIN_ACCOUNT',
                    next_billing_date: '2099-12-31T23:59:59.000Z',
                    plan_id: 'ADMIN',
                });
            }
            setIsAuthLoading(false);
        });
        return unsub;
    }, []);

    // Firestore에서 구독 상태 실시간 감시 (관리자 계정은 건너뜀)
    useEffect(() => {
        if (!user) return;
        // 관리자 계정은 이미 인증 리스너에서 구독 상태가 설정됨
        if (user.email && ADMIN_EMAILS.includes(user.email)) return;

        let unsub: Unsubscribe;
        try {
            const userDocRef = doc(db, 'users', user.uid);
            unsub = onSnapshot(userDocRef, (snap) => {
                if (snap.exists()) {
                    const data = snap.data();
                    const profile: UserProfile = {
                        uid: user.uid,
                        email: data.email || user.email || '',
                        name: data.name || '',
                        phone: data.phone,
                        created_at: data.created_at?.toDate?.()?.toISOString() || '',
                        subscription_status: data.subscription_status || 'none',
                        paypal_subscription_id: data.paypal_subscription_id,
                        next_billing_date: data.next_billing_date,
                        plan_id: data.plan_id,
                    };
                    setUserProfile(profile);
                    setSubscriptionStatus(profile.subscription_status);
                }
            }, (err) => {
                console.error('구독 상태 실시간 감시 오류:', err);
            });
        } catch (e) {
            console.error('구독 실시간 리스너 설정 실패:', e);
        }

        return () => {
            if (unsub) unsub();
        };
    }, [user]);

    // 구독 상태 확인
    const checkSubscription = useCallback(async (): Promise<boolean> => {
        if (!user) return false;
        try {
            const profile = await api.auth.getUserProfile(user.uid);
            if (profile) {
                setUserProfile(profile);
                setSubscriptionStatus(profile.subscription_status);

                // 만료일 체크
                if (profile.next_billing_date) {
                    const nextBilling = new Date(profile.next_billing_date);
                    if (nextBilling < new Date() && profile.subscription_status === 'active') {
                        // 만료됨 → 상태 업데이트
                        await api.auth.updateSubscription(user.uid, {
                            subscription_status: 'expired',
                        } as any);
                        setSubscriptionStatus('expired');
                        return false;
                    }
                }
                return profile.subscription_status === 'active';
            }
            return false;
        } catch (e) {
            console.error('구독 확인 실패:', e);
            return false;
        }
    }, [user]);

    // 구독 활성화 (PayPal 결제 완료 후 호출)
    const activateSubscription = useCallback(async (paypalSubscriptionId: string) => {
        if (!user) return;
        setIsLoading(true);
        try {
            // 다음 결제일 = 현재 + 30일
            const nextBilling = new Date();
            nextBilling.setDate(nextBilling.getDate() + 30);

            await api.auth.updateSubscription(user.uid, {
                subscription_status: 'active',
                paypal_subscription_id: paypalSubscriptionId,
                next_billing_date: nextBilling.toISOString(),
                plan_id: PAYPAL_CONFIG.planId,
            } as any);

            setSubscriptionStatus('active');
        } catch (e) {
            console.error('구독 활성화 실패:', e);
            throw e;
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    // 구독 취소
    const cancelSubscription = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            await api.auth.updateSubscription(user.uid, {
                subscription_status: 'cancelled',
            } as any);
            setSubscriptionStatus('cancelled');
        } catch (e) {
            console.error('구독 취소 실패:', e);
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    // 프로필 새로고침
    const refreshProfile = useCallback(async () => {
        if (!user) return;
        try {
            const profile = await api.auth.getUserProfile(user.uid);
            if (profile) {
                setUserProfile(profile);
                setSubscriptionStatus(profile.subscription_status);
            }
        } catch (e) {
            console.error('프로필 새로고침 실패:', e);
        }
    }, [user]);

    // 로그아웃
    const logout = useCallback(async () => {
        await api.auth.logout();
        setUser(null);
        setUserProfile(null);
        setSubscriptionStatus('none');
    }, []);

    const value: SubscriptionContextType = {
        user,
        userProfile,
        subscriptionStatus,
        isSubscribed,
        isLoading,
        isAuthLoading,
        checkSubscription,
        activateSubscription,
        cancelSubscription,
        refreshProfile,
        logout,
    };

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
        </SubscriptionContext.Provider>
    );
};

// ============================================
// Hook
// ============================================
export const useSubscription = (): SubscriptionContextType => {
    const context = useContext(SubscriptionContext);
    if (!context) {
        throw new Error('useSubscription must be used within a SubscriptionProvider');
    }
    return context;
};

export default SubscriptionContext;
