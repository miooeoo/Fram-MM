/**
 * 로그인/회원가입 화면
 * 
 * Firebase Auth 기반 이메일/비밀번호 인증.
 * 프리미엄 다크 테마 디자인.
 * 관리자 간편 로그인 지원.
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
    ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';

// ============================================
// 관리자 계정 매핑
// Firebase Auth는 이메일 형식 + 6자 이상 비밀번호 필요
// 간편 ID/PW를 내부적으로 변환합니다
// ============================================
const ADMIN_CREDENTIALS = {
    simpleId: 'U',
    simplePw: '1',
    firebaseEmail: 'admin@muloreum.farm',
    firebasePw: 'admin1muloreum',
    name: '관리자',
};

export default function LoginScreen() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [adminTapCount, setAdminTapCount] = useState(0);

    // 로고를 5번 빠르게 탭하면 숨겨진 관리자 로그인 실행 (이스터에그)
    const handleLogoTap = () => {
        setAdminTapCount(prev => {
            const newCount = prev + 1;
            if (newCount >= 5) {
                handleAdminLogin();
                return 0;
            }
            return newCount;
        });

        // 1초 뒤 탭 카운트 리셋 (빠른 탭만 인정)
        setTimeout(() => setAdminTapCount(0), 1000);
    };

    // 관리자 간편 로그인
    const handleAdminLogin = async () => {
        setLoading(true);
        try {
            // 먼저 로그인 시도
            await api.auth.login(ADMIN_CREDENTIALS.firebaseEmail, ADMIN_CREDENTIALS.firebasePw);
        } catch (loginErr: any) {
            // 계정이 없으면 자동 생성
            if (loginErr.code === 'auth/user-not-found' || loginErr.code === 'auth/invalid-credential') {
                try {
                    await api.auth.register(
                        ADMIN_CREDENTIALS.firebaseEmail,
                        ADMIN_CREDENTIALS.firebasePw,
                        ADMIN_CREDENTIALS.name,
                    );
                    // 회원가입 후 바로 구독 활성 상태 설정
                } catch (regErr: any) {
                    let msg = '관리자 계정 생성에 실패했습니다.';
                    if (regErr.code === 'auth/email-already-in-use') {
                        // 이미 있지만 비밀번호가 달라서 로그인 실패한 경우
                        msg = '관리자 계정 비밀번호가 일치하지 않습니다.';
                    } else {
                        msg = regErr.message || msg;
                    }
                    Alert.alert('오류', msg);
                    setLoading(false);
                    return;
                }
            } else {
                Alert.alert('오류', loginErr.message || '로그인 실패');
                setLoading(false);
                return;
            }
        }
        // 인증 상태 변경으로 자동 내비게이션됨
        setLoading(false);
    };

    const handleSubmit = async () => {
        if (!email.trim() || !password.trim()) {
            Alert.alert('알림', '이메일과 비밀번호를 입력해주세요.');
            return;
        }

        if (!isLogin && !name.trim()) {
            Alert.alert('알림', '이름을 입력해주세요.');
            return;
        }

        setLoading(true);
        try {
            if (isLogin) {
                await api.auth.login(email.trim(), password);
            } else {
                await api.auth.register(email.trim(), password, name.trim(), phone.trim());
            }
            // Auth state change가 감지되어 자동으로 이동됨
        } catch (e: any) {
            let msg = '알 수 없는 오류가 발생했습니다.';
            if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') msg = '이메일 또는 비밀번호가 올바르지 않습니다.';
            else if (e.code === 'auth/wrong-password') msg = '비밀번호가 올바르지 않습니다.';
            else if (e.code === 'auth/email-already-in-use') msg = '이미 사용 중인 이메일입니다.';
            else if (e.code === 'auth/weak-password') msg = '비밀번호는 6자 이상이어야 합니다.';
            else if (e.code === 'auth/invalid-email') msg = '이메일 형식이 올바르지 않습니다.';
            else if (e.code === 'auth/configuration-not-found') msg = 'Firebase 인증 설정을 확인해주세요.';
            Alert.alert('오류', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient colors={['#0a0a1a', '#1a1a3e', '#0d1b2a']} style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* 로고 영역 (이스터에그 터치 영역) */}
                    <TouchableOpacity
                        style={styles.logoSection}
                        activeOpacity={1}
                        onPress={handleLogoTap}
                    >
                        <View style={styles.iconCircle}>
                            <Ionicons name="water" size={48} color="#4fc3f7" />
                        </View>
                        <Text style={styles.appName}>물오름팜</Text>
                        <Text style={styles.appTagline}>스마트 양식장 관리 시스템</Text>
                    </TouchableOpacity>

                    {/* 폼 영역 */}
                    <View style={styles.formCard}>
                        {/* 탭 전환 */}
                        <View style={styles.tabRow}>
                            <TouchableOpacity
                                style={[styles.tab, isLogin && styles.tabActive]}
                                onPress={() => setIsLogin(true)}
                            >
                                <Text style={[styles.tabText, isLogin && styles.tabTextActive]}>
                                    로그인
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tab, !isLogin && styles.tabActive]}
                                onPress={() => setIsLogin(false)}
                            >
                                <Text style={[styles.tabText, !isLogin && styles.tabTextActive]}>
                                    회원가입
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* 소셜 로그인 버튼 (더미 UI) */}
                        <View style={styles.socialLoginContainer}>
                            <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#FEE500', marginBottom: 12 }]}>
                                <Ionicons name="chatbubble" size={18} color="#000" />
                                <Text style={[styles.socialButtonText, { color: '#000', marginLeft: 8 }]}>카카오 로그인</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#03C75A', marginBottom: 12 }]}>
                                <Text style={[styles.socialButtonText, { color: '#FFF', fontWeight: 'bold', fontSize: 16 }]}>N</Text>
                                <Text style={[styles.socialButtonText, { color: '#FFF', marginLeft: 8 }]}>네이버 로그인</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#000' }]}>
                                <Ionicons name="logo-apple" size={18} color="#FFF" />
                                <Text style={[styles.socialButtonText, { color: '#FFF', marginLeft: 8 }]}>Apple로 로그인</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.dividerRow}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>또는 이메일로 계속하기</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        {/* 입력 필드 */}
                        {!isLogin && (
                            <View style={styles.inputWrapper}>
                                <Ionicons name="person-outline" size={20} color="#8899aa" style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="이름"
                                    placeholderTextColor="#667788"
                                    value={name}
                                    onChangeText={setName}
                                    autoCapitalize="words"
                                />
                            </View>
                        )}

                        <View style={styles.inputWrapper}>
                            <Ionicons name="mail-outline" size={20} color="#8899aa" style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="이메일"
                                placeholderTextColor="#667788"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        <View style={styles.inputWrapper}>
                            <Ionicons name="lock-closed-outline" size={20} color="#8899aa" style={styles.inputIcon} />
                            <TextInput
                                style={[styles.input, { flex: 1 }]}
                                placeholder="비밀번호 (6자 이상)"
                                placeholderTextColor="#667788"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                <Ionicons
                                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                    size={20}
                                    color="#8899aa"
                                />
                            </TouchableOpacity>
                        </View>

                        {!isLogin && (
                            <View style={styles.inputWrapper}>
                                <Ionicons name="call-outline" size={20} color="#8899aa" style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="전화번호 (선택)"
                                    placeholderTextColor="#667788"
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        )}

                        {/* 제출 버튼 */}
                        <TouchableOpacity
                            style={styles.submitButton}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            <LinearGradient
                                colors={['#4fc3f7', '#0288d1']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.submitGradient}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.submitText}>
                                        {isLogin ? '로그인' : '가입하기'}
                                    </Text>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>

                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    keyboardView: { flex: 1 },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
    },
    logoSection: {
        alignItems: 'center',
        marginBottom: 40,
    },
    iconCircle: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: 'rgba(79, 195, 247, 0.1)',
        borderWidth: 2,
        borderColor: 'rgba(79, 195, 247, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    appName: {
        fontSize: 32,
        fontWeight: '800',
        color: '#ffffff',
        letterSpacing: 2,
    },
    appTagline: {
        fontSize: 14,
        color: '#8899aa',
        marginTop: 8,
        letterSpacing: 1,
    },
    formCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 20,
        padding: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    tabRow: {
        flexDirection: 'row',
        marginBottom: 24,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 12,
        padding: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 10,
    },
    tabActive: {
        backgroundColor: 'rgba(79, 195, 247, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(79, 195, 247, 0.3)',
    },
    tabText: {
        fontSize: 15,
        color: '#667788',
        fontWeight: '600',
    },
    tabTextActive: {
        color: '#4fc3f7',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        paddingHorizontal: 16,
        marginBottom: 12,
        height: 52,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        color: '#ffffff',
        fontSize: 15,
    },
    submitButton: {
        marginTop: 12,
        borderRadius: 14,
        overflow: 'hidden',
    },
    submitGradient: {
        paddingVertical: 16,
        alignItems: 'center',
        borderRadius: 14,
    },
    submitText: {
        color: '#ffffff',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: 1,
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    dividerText: {
        color: '#667788',
        fontSize: 13,
        marginHorizontal: 12,
    },
    socialLoginContainer: {
        marginBottom: 16,
    },
    socialButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
    },
    socialButtonText: {
        fontSize: 15,
        fontWeight: '600',
    },
});
