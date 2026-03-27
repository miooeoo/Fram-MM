/**
 * 구독 가드 컴포넌트
 * 
 * 구독 상태가 'active'가 아닌 경우
 * children 대신 구독 안내 화면을 표시합니다.
 * 
 * 사용법:
 *   <SubscriptionGuard>
 *     <ProtectedContent />
 *   </SubscriptionGuard>
 */

import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSubscription } from '../context/SubscriptionContext';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';

interface SubscriptionGuardProps {
    children: React.ReactNode;
    /** 잠금 화면 표시 대신 완전히 숨길지 여부 */
    hideCompletely?: boolean;
    /** 커스텀 잠금 메시지 */
    lockMessage?: string;
}

export default function SubscriptionGuard({
    children,
    hideCompletely = false,
    lockMessage,
}: SubscriptionGuardProps) {
    const { isSubscribed, isAuthLoading, user } = useSubscription();
    const navigation = useNavigation<NavigationProp<RootStackParamList>>();

    // 인증 로딩 중
    if (isAuthLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4fc3f7" />
                <Text style={styles.loadingText}>인증 확인 중...</Text>
            </View>
        );
    }

    // 로그인이 안 된 경우
    if (!user) {
        if (hideCompletely) return null;
        return (
            <View style={styles.container}>
                <LinearGradient
                    colors={['rgba(79,195,247,0.08)', 'rgba(79,195,247,0.02)']}
                    style={styles.card}
                >
                    <Ionicons name="person-circle-outline" size={56} color="#4fc3f7" />
                    <Text style={styles.title}>로그인이 필요합니다</Text>
                    <Text style={styles.description}>
                        이 기능을 사용하려면 먼저 로그인해주세요.
                    </Text>
                    <TouchableOpacity
                        style={styles.button}
                        onPress={() => navigation.navigate('Login')}
                    >
                        <LinearGradient
                            colors={['#4fc3f7', '#0288d1']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.buttonGradient}
                        >
                            <Ionicons name="log-in-outline" size={20} color="#fff" />
                            <Text style={styles.buttonText}>  로그인</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </LinearGradient>
            </View>
        );
    }

    // 구독이 활성화된 경우 → children 표시
    if (isSubscribed) {
        return <>{children}</>;
    }

    // 구독이 비활성인 경우 → 잠금 화면
    if (hideCompletely) return null;

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['rgba(255,215,0,0.06)', 'rgba(255,215,0,0.01)']}
                style={styles.card}
            >
                <View style={styles.lockIconCircle}>
                    <Ionicons name="lock-closed" size={36} color="#ffd700" />
                </View>

                <Text style={styles.title}>프리미엄 기능</Text>
                <Text style={styles.description}>
                    {lockMessage || '이 기능은 프리미엄 구독자만 이용할 수 있습니다.\n구독하고 모든 기능을 잠금 해제하세요!'}
                </Text>

                <TouchableOpacity
                    style={styles.button}
                    onPress={() => navigation.navigate('Subscription')}
                >
                    <LinearGradient
                        colors={['#ffd700', '#ff8f00']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.buttonGradient}
                    >
                        <Ionicons name="diamond" size={20} color="#000" />
                        <Text style={[styles.buttonText, { color: '#000' }]}>  구독하기</Text>
                    </LinearGradient>
                </TouchableOpacity>
            </LinearGradient>
        </View>
    );
}

// ============================================
// 스타일
// ============================================
const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    loadingText: {
        fontSize: 14,
        color: '#8899aa',
        marginTop: 12,
    },
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
    },
    card: {
        width: '100%',
        borderRadius: 20,
        padding: 32,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    lockIconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255, 215, 0, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: '#ffffff',
        marginTop: 16,
        marginBottom: 8,
    },
    description: {
        fontSize: 14,
        color: '#8899aa',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    button: {
        borderRadius: 14,
        overflow: 'hidden',
        width: '100%',
    },
    buttonGradient: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 16,
        borderRadius: 14,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#ffffff',
    },
});
