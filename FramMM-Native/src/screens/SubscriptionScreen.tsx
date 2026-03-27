/**
 * 구독 결제 화면
 * 
 * PayPal WebView 기반 월 구독 결제 처리.
 * 구독 플랜 안내 + PayPal 결제 창을 표시합니다.
 */

import React, { useState, useRef, useCallback } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    Alert,
    Modal,
    SafeAreaView,
} from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSubscription, PAYPAL_CONFIG } from '../context/SubscriptionContext';

// ============================================
// PayPal 구독 버튼 HTML
// ============================================
const getPayPalHTML = (planId: string): string => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      margin: 0; padding: 40px 20px;
      background: #0a0a1a; color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      min-height: 100vh;
    }
    #paypal-button-container { width: 100%; max-width: 400px; }
    .loading { text-align: center; color: #8899aa; font-size: 14px; }
  </style>
</head>
<body>
  <div id="paypal-button-container"></div>
  <p class="loading" id="loading">PayPal 결제 버튼 로딩 중...</p>
  <script src="https://www.paypal.com/sdk/js?client-id=YOUR_PAYPAL_CLIENT_ID&vault=true&intent=subscription"></script>
  <script>
    document.getElementById('loading').style.display = 'none';
    paypal.Buttons({
      style: { shape: 'pill', color: 'blue', layout: 'vertical', label: 'subscribe' },
      createSubscription: function(data, actions) {
        return actions.subscription.create({ plan_id: '${planId}' });
      },
      onApprove: function(data) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'SUBSCRIPTION_SUCCESS',
          subscriptionID: data.subscriptionID,
          orderID: data.orderID
        }));
      },
      onCancel: function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SUBSCRIPTION_CANCELLED' }));
      },
      onError: function(err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'SUBSCRIPTION_ERROR',
          error: err.toString()
        }));
      }
    }).render('#paypal-button-container');
  </script>
</body>
</html>
`;

// ============================================
// 혜택 항목 컴포넌트
// ============================================
const FeatureItem = ({ icon, title, desc }: { icon: string; title: string; desc: string }) => (
    <View style={styles.featureItem}>
        <View style={styles.featureIcon}>
            <Ionicons name={icon as any} size={22} color="#4fc3f7" />
        </View>
        <View style={styles.featureText}>
            <Text style={styles.featureTitle}>{title}</Text>
            <Text style={styles.featureDesc}>{desc}</Text>
        </View>
    </View>
);

// ============================================
// 메인 화면
// ============================================
export default function SubscriptionScreen() {
    const { isSubscribed, subscriptionStatus, activateSubscription, cancelSubscription, userProfile, isLoading } = useSubscription();
    const [showPayPal, setShowPayPal] = useState(false);
    const [paypalLoading, setPaypalLoading] = useState(true);
    const webViewRef = useRef<WebView>(null);

    // WebView 메시지 처리 (PayPal 결제 결과)
    const handleWebViewMessage = useCallback(async (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);

            switch (data.type) {
                case 'SUBSCRIPTION_SUCCESS':
                    setShowPayPal(false);
                    await activateSubscription(data.subscriptionID);
                    Alert.alert(
                        '🎉 구독 완료!',
                        '물오름팜 프리미엄 구독이 활성화되었습니다.\n모든 기능을 자유롭게 이용하세요!',
                        [{ text: '확인' }]
                    );
                    break;

                case 'SUBSCRIPTION_CANCELLED':
                    setShowPayPal(false);
                    Alert.alert('알림', '결제가 취소되었습니다.');
                    break;

                case 'SUBSCRIPTION_ERROR':
                    setShowPayPal(false);
                    Alert.alert('결제 오류', '결제 처리 중 오류가 발생했습니다.\n다시 시도해주세요.');
                    break;
            }
        } catch (e) {
            console.error('WebView 메시지 파싱 오류:', e);
        }
    }, [activateSubscription]);

    // 구독 취소 확인
    const handleCancel = () => {
        Alert.alert(
            '구독 취소',
            '정말 구독을 취소하시겠습니까?\n현재 결제 기간이 끝날 때까지 서비스를 이용할 수 있습니다.',
            [
                { text: '아니오', style: 'cancel' },
                { text: '취소하기', style: 'destructive', onPress: cancelSubscription },
            ]
        );
    };

    // ==========================================
    // 이미 구독 중인 경우
    // ==========================================
    if (isSubscribed) {
        return (
            <LinearGradient colors={['#0a0a1a', '#1a1a3e', '#0d1b2a']} style={styles.container}>
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <View style={styles.activeCard}>
                        <View style={styles.activeBadge}>
                            <Ionicons name="checkmark-circle" size={28} color="#4caf50" />
                            <Text style={styles.activeBadgeText}>프리미엄 활성</Text>
                        </View>

                        <Text style={styles.activeTitle}>물오름팜 프리미엄</Text>
                        <Text style={styles.activeSubtitle}>모든 기능을 이용 중입니다</Text>

                        <View style={styles.divider} />

                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>구독 ID</Text>
                            <Text style={styles.infoValue} numberOfLines={1}>
                                {userProfile?.paypal_subscription_id || '-'}
                            </Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>다음 결제일</Text>
                            <Text style={styles.infoValue}>
                                {userProfile?.next_billing_date
                                    ? new Date(userProfile.next_billing_date).toLocaleDateString('ko-KR')
                                    : '-'}
                            </Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>월 요금</Text>
                            <Text style={styles.infoValue}>{PAYPAL_CONFIG.monthlyPriceKRW}</Text>
                        </View>

                        <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
                            <Text style={styles.cancelButtonText}>구독 취소</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </LinearGradient>
        );
    }

    // ==========================================
    // 구독 안내 + 결제 화면
    // ==========================================
    return (
        <LinearGradient colors={['#0a0a1a', '#1a1a3e', '#0d1b2a']} style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* 헤더 */}
                <View style={styles.header}>
                    <Ionicons name="diamond" size={48} color="#ffd700" />
                    <Text style={styles.headerTitle}>물오름팜 프리미엄</Text>
                    <Text style={styles.headerSubtitle}>
                        스마트 양식장 관리의 모든 기능을 이용하세요
                    </Text>
                </View>

                {/* 가격 카드 */}
                <View style={styles.priceCard}>
                    <Text style={styles.priceAmount}>{PAYPAL_CONFIG.monthlyPriceKRW}</Text>
                    <Text style={styles.pricePeriod}>/ 월</Text>
                    <Text style={styles.priceUsd}>({PAYPAL_CONFIG.monthlyPrice} USD)</Text>
                </View>

                {/* 혜택 리스트 */}
                <View style={styles.featuresCard}>
                    <Text style={styles.featuresTitle}>프리미엄 혜택</Text>
                    <FeatureItem
                        icon="analytics"
                        title="실시간 센서 모니터링"
                        desc="수온, 산소량, pH 등 실시간 확인"
                    />
                    <FeatureItem
                        icon="hardware-chip"
                        title="장비 원격 제어"
                        desc="산소펌프, 히터, 밸브 등 원격 조작"
                    />
                    <FeatureItem
                        icon="notifications"
                        title="스마트 알림"
                        desc="이상 수치 감지 시 즉시 알림"
                    />
                    <FeatureItem
                        icon="bar-chart"
                        title="성장 분석 & 리포트"
                        desc="사육 데이터 분석 및 성장 추적"
                    />
                    <FeatureItem
                        icon="fish"
                        title="무제한 수조 관리"
                        desc="수조 수 제한 없이 관리 가능"
                    />
                    <FeatureItem
                        icon="shield-checkmark"
                        title="질병 분석"
                        desc="AI 기반 어류 질병 분석 제공"
                    />
                </View>

                {/* 만료/취소 상태 안내 */}
                {(subscriptionStatus === 'expired' || subscriptionStatus === 'cancelled') && (
                    <View style={styles.warningCard}>
                        <Ionicons name="warning" size={20} color="#ff9800" />
                        <Text style={styles.warningText}>
                            {subscriptionStatus === 'expired'
                                ? '구독이 만료되었습니다. 재구독하여 서비스를 계속 이용하세요.'
                                : '구독이 취소되었습니다. 재구독하여 서비스를 계속 이용하세요.'}
                        </Text>
                    </View>
                )}

                {/* 구독 버튼 */}
                <TouchableOpacity
                    style={styles.subscribeButton}
                    onPress={() => setShowPayPal(true)}
                    disabled={isLoading}
                >
                    <LinearGradient
                        colors={['#ffd700', '#ff8f00']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.subscribeGradient}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#000" />
                        ) : (
                            <>
                                <Ionicons name="card" size={22} color="#000" />
                                <Text style={styles.subscribeText}>  지금 구독하기</Text>
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                <Text style={styles.disclaimer}>
                    언제든지 취소할 수 있습니다. 구독 기간 종료 시까지 서비스가 유지됩니다.
                </Text>
            </ScrollView>

            {/* PayPal WebView 모달 */}
            <Modal visible={showPayPal} animationType="slide" presentationStyle="pageSheet">
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={() => setShowPayPal(false)}>
                            <Ionicons name="close" size={28} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>PayPal 결제</Text>
                        <View style={{ width: 28 }} />
                    </View>

                    {paypalLoading && (
                        <View style={styles.webviewLoading}>
                            <ActivityIndicator size="large" color="#4fc3f7" />
                            <Text style={styles.webviewLoadingText}>결제 페이지 로딩 중...</Text>
                        </View>
                    )}

                    <WebView
                        ref={webViewRef}
                        source={{ html: getPayPalHTML(PAYPAL_CONFIG.planId) }}
                        onMessage={handleWebViewMessage}
                        onLoadEnd={() => setPaypalLoading(false)}
                        javaScriptEnabled
                        domStorageEnabled
                        style={styles.webview}
                    />
                </SafeAreaView>
            </Modal>
        </LinearGradient>
    );
}

// ============================================
// 스타일
// ============================================
const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 24, paddingBottom: 48 },

    // 헤더
    header: { alignItems: 'center', marginBottom: 24 },
    headerTitle: { fontSize: 28, fontWeight: '800', color: '#ffd700', marginTop: 12 },
    headerSubtitle: { fontSize: 14, color: '#8899aa', marginTop: 8, textAlign: 'center' },

    // 가격 카드
    priceCard: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 215, 0, 0.08)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 215, 0, 0.2)',
        padding: 20,
        marginBottom: 24,
    },
    priceAmount: { fontSize: 36, fontWeight: '900', color: '#ffd700' },
    pricePeriod: { fontSize: 16, color: '#8899aa', marginLeft: 4 },
    priceUsd: { fontSize: 13, color: '#667788', marginLeft: 8 },

    // 혜택
    featuresCard: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        marginBottom: 20,
    },
    featuresTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 16 },
    featureItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    featureIcon: {
        width: 42, height: 42, borderRadius: 12,
        backgroundColor: 'rgba(79,195,247,0.1)',
        justifyContent: 'center', alignItems: 'center', marginRight: 14,
    },
    featureText: { flex: 1 },
    featureTitle: { fontSize: 15, fontWeight: '600', color: '#ffffff' },
    featureDesc: { fontSize: 12, color: '#778899', marginTop: 2 },

    // 경고
    warningCard: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(255, 152, 0, 0.1)',
        borderRadius: 12, padding: 14, marginBottom: 20,
        borderWidth: 1, borderColor: 'rgba(255, 152, 0, 0.2)',
    },
    warningText: { flex: 1, fontSize: 13, color: '#ffb74d', marginLeft: 10, lineHeight: 18 },

    // 구독 버튼
    subscribeButton: { borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
    subscribeGradient: {
        flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
        paddingVertical: 18, borderRadius: 16,
    },
    subscribeText: { fontSize: 18, fontWeight: '800', color: '#000' },
    disclaimer: { fontSize: 11, color: '#556677', textAlign: 'center', lineHeight: 16 },

    // 활성 카드
    activeCard: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 20, padding: 28,
        borderWidth: 1, borderColor: 'rgba(76, 175, 80, 0.2)',
        marginTop: 32,
    },
    activeBadge: {
        flexDirection: 'row', alignItems: 'center', alignSelf: 'center', marginBottom: 16,
        backgroundColor: 'rgba(76, 175, 80, 0.12)',
        paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    },
    activeBadgeText: { fontSize: 15, fontWeight: '700', color: '#4caf50', marginLeft: 8 },
    activeTitle: { fontSize: 24, fontWeight: '800', color: '#fff', textAlign: 'center' },
    activeSubtitle: { fontSize: 14, color: '#8899aa', textAlign: 'center', marginTop: 6 },
    divider: {
        height: 1, backgroundColor: 'rgba(255,255,255,0.06)',
        marginVertical: 20,
    },
    infoRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 10,
    },
    infoLabel: { fontSize: 14, color: '#778899' },
    infoValue: { fontSize: 14, color: '#ffffff', fontWeight: '600', maxWidth: '55%' },
    cancelButton: {
        marginTop: 24, paddingVertical: 14, alignItems: 'center',
        borderRadius: 12, borderWidth: 1, borderColor: 'rgba(244, 67, 54, 0.3)',
        backgroundColor: 'rgba(244, 67, 54, 0.06)',
    },
    cancelButtonText: { fontSize: 15, fontWeight: '600', color: '#ef5350' },

    // 모달
    modalContainer: { flex: 1, backgroundColor: '#0a0a1a' },
    modalHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    modalTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
    webview: { flex: 1 },
    webviewLoading: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        justifyContent: 'center', alignItems: 'center', zIndex: 10,
        backgroundColor: '#0a0a1a',
    },
    webviewLoadingText: { fontSize: 14, color: '#8899aa', marginTop: 12 },
});
