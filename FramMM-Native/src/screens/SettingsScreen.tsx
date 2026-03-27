import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Switch,
    StyleSheet,
    TextInput,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { useDevices } from '../context/DeviceContext';
import { useBusiness } from '../context/BusinessContext';
import BusinessEditModal from '../components/BusinessEditModal';
import InsightCard from '../components/InsightCard';
import SubscriptionGuard from '../components/SubscriptionGuard';

/**
 * 설정 화면 - 기기 제어, 알림, 자동화 설정
 */
const SettingsScreen: React.FC = () => {
    const {
        globalDevices,
        setGlobalDevice,
        settings,
        updateSettings,
        logs: deviceLogs,
        activateEmergencyStop,
        activateOxygenPump,
        feedAll,
    } = useDevices();

    const { businessData } = useBusiness();
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const [activeSection, setActiveSection] = useState<string>('devices');

    // 섹션 토글
    const renderSection = (id: string, title: string, icon: string) => (
        <TouchableOpacity
            style={[
                styles.sectionTab,
                activeSection === id && styles.sectionTabActive
            ]}
            onPress={() => setActiveSection(id)}
        >
            <Ionicons
                name={icon as any}
                size={20}
                color={activeSection === id ? colors.primary : colors.text.muted}
            />
            <Text style={[
                styles.sectionTabText,
                activeSection === id && styles.sectionTabTextActive
            ]}>{title}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>설정</Text>
                <Text style={styles.headerSubtitle}>기기 제어 및 앱 설정</Text>
            </View>

            {/* 섹션 탭 */}
            <View style={styles.sectionTabs}>
                {renderSection('devices', '제어', 'game-controller')}
                {renderSection('business', '경영', 'bar-chart')}
                {renderSection('automation', '자동화', 'timer')}
                {renderSection('notifications', '알림', 'notifications')}
                {renderSection('independence', '독립', 'briefcase')}
                {renderSection('logs', '로그', 'document-text')}
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* 기기 제어 섹션 (빠른 액션) */}
                {activeSection === 'devices' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>빠른 액션</Text>
                        <Text style={styles.sectionDescription}>
                            자주 사용하는 기기 제어 기능
                        </Text>

                        <View style={styles.actionsGrid}>
                            <ActionButton
                                icon="aperture"
                                label="산소 공급"
                                color={globalDevices.oxygenPump ? colors.accent : colors.text.muted}
                                onPress={() => {
                                    activateOxygenPump();
                                    Alert.alert('산소 공급', '전체 수조 산소 공급을 시작합니다.');
                                }}
                                isPrimary
                            />
                            <ActionButton
                                icon="thermometer"
                                label="히터 제어"
                                color={globalDevices.heater ? colors.warning : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('heater', !globalDevices.heater);
                                    Alert.alert('히터 제어', globalDevices.heater ? '전체 히터를 끕니다.' : '전체 히터를 가동합니다.');
                                }}
                            />
                            <ActionButton
                                icon="water"
                                label="자동 급이"
                                color={globalDevices.feeder ? '#EC4899' : colors.text.muted}
                                onPress={() => feedAll()}
                            />
                            <ActionButton
                                icon="bulb"
                                label="조명 제어"
                                color={globalDevices.light ? '#fbbf24' : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('light', !globalDevices.light);
                                    Alert.alert('조명 제어', globalDevices.light ? '전체 조명을 끕니다.' : '전체 조명을 켭니다.');
                                }}
                            />
                            <ActionButton
                                icon="snow"
                                label="냉각기"
                                color={globalDevices.cooler ? '#22d3ee' : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('cooler', !globalDevices.cooler);
                                    Alert.alert('냉각기 제어', globalDevices.cooler ? '전체 냉각기를 끕니다.' : '전체 냉각기를 가동합니다.');
                                }}
                            />
                            <ActionButton
                                icon="water-outline"
                                label="수질 펌프"
                                color={globalDevices.waterPump ? colors.primary : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('waterPump', !globalDevices.waterPump);
                                    Alert.alert('수질 펌프', globalDevices.waterPump ? '전체 펌프를 정지합니다.' : '전체 펌프를 가동합니다.');
                                }}
                            />
                            <ActionButton
                                icon="stop-circle"
                                label="비상 정지"
                                color="#ef4444"
                                onPress={() => {
                                    Alert.alert(
                                        '비상 정지',
                                        '모든 기기를 정지하시겠습니까?',
                                        [
                                            { text: '취소', style: 'cancel' },
                                            {
                                                text: '정지',
                                                style: 'destructive',
                                                onPress: () => activateEmergencyStop()
                                            }
                                        ]
                                    );
                                }}
                            />
                        </View>
                    </View>
                )}

                {/* 경영 섹션 (New) */}
                {activeSection === 'business' && (
                    <View style={styles.section}>
                        <View style={styles.bizHeader}>
                            <View style={styles.bizTitleRow}>
                                <Ionicons name="bar-chart" size={20} color={colors.primary} />
                                <Text style={styles.bizTitle}>2026년 예상 경영 성과</Text>
                            </View>
                            <TouchableOpacity onPress={() => setIsEditModalOpen(true)}>
                                <Ionicons name="create-outline" size={24} color={colors.text.muted} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.bizGrid}>
                            {/* Net Profit Card */}
                            <View style={styles.bizCard}>
                                <Text style={styles.bizLabel}>예상 순수익</Text>
                                <CountUp
                                    end={businessData.netProfit}
                                    suffix="원"
                                    style={styles.bizValueHighlight}
                                />
                                <View style={styles.bizBadgeSafe}>
                                    <Text style={styles.bizBadgeTextSafe}>
                                        전년 대비 +{(Number(businessData.netProfit) / 48000000 * 10 - 10).toFixed(1)}%
                                    </Text>
                                </View>
                            </View>

                            {/* FCR Card */}
                            <View style={styles.bizCard}>
                                <View style={styles.fcrRow}>
                                    <Text style={styles.bizLabel}>목표 FCR </Text>
                                    <Text style={[styles.bizLabel, { color: colors.primary }]}>
                                        {businessData.targetFcr}
                                    </Text>
                                </View>

                                <View style={styles.bizProgressBg}>
                                    <View style={[styles.bizProgressFill, { width: `${(Number(businessData.targetFcr) / Number(businessData.currentFcr)) * 100}%` }]} />
                                </View>

                                <Text style={styles.bizValue}>{businessData.currentFcr}</Text>
                                <Text style={styles.bizStatusText}>
                                    {Number(businessData.currentFcr) <= Number(businessData.targetFcr) ? '목표 달성!' : '개선 필요'}
                                </Text>
                            </View>
                        </View>

                        {/* Insight Card */}
                        <View style={{ marginTop: spacing.lg }}>
                            <SubscriptionGuard lockMessage="AI 기반 맞춤형 경영 인사이트 분석 기능은 프리미엄 구독자에게만 제공됩니다.">
                                <InsightCard onPress={() => { }} />
                            </SubscriptionGuard>
                        </View>
                    </View>
                )}

                {/* 자동화 섹션 */}
                {activeSection === 'automation' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>자동화 설정</Text>
                        <Text style={styles.sectionDescription}>
                            센서 데이터 기반 자동 제어
                        </Text>

                        {/* 자동 산소 공급 */}
                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: `${colors.accent}1A` }]}>
                                    <Ionicons name="water" size={20} color={colors.accent} />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>자동 산소 공급</Text>
                                    <Text style={styles.automationDesc}>
                                        용존산소가 {settings.autoOxygenThreshold}mg/L 이하일 때 자동 가동
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.thresholdRow}>
                                <Text style={styles.thresholdLabel}>임계값 (mg/L)</Text>
                                <View style={styles.thresholdInput}>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoOxygenThreshold: Math.max(3, settings.autoOxygenThreshold - 0.5)
                                        })}
                                    >
                                        <Ionicons name="remove" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                    <Text style={styles.thresholdValue}>{settings.autoOxygenThreshold}</Text>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoOxygenThreshold: Math.min(8, settings.autoOxygenThreshold + 0.5)
                                        })}
                                    >
                                        <Ionicons name="add" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 자동 히터 */}
                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: `${colors.warning}1A` }]}>
                                    <Ionicons name="thermometer" size={20} color={colors.warning} />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>자동 히터</Text>
                                    <Text style={styles.automationDesc}>
                                        수온이 {settings.autoHeaterThreshold}°C 이하일 때 자동 가동
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.thresholdRow}>
                                <Text style={styles.thresholdLabel}>임계값 (°C)</Text>
                                <View style={styles.thresholdInput}>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoHeaterThreshold: Math.max(15, settings.autoHeaterThreshold - 1)
                                        })}
                                    >
                                        <Ionicons name="remove" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                    <Text style={styles.thresholdValue}>{settings.autoHeaterThreshold}</Text>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoHeaterThreshold: Math.min(25, settings.autoHeaterThreshold + 1)
                                        })}
                                    >
                                        <Ionicons name="add" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 자동 냉각 */}
                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: '#22d3ee1A' }]}>
                                    <Ionicons name="snow" size={20} color="#22d3ee" />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>자동 냉각</Text>
                                    <Text style={styles.automationDesc}>
                                        수온이 {settings.autoCoolerThreshold}°C 이상일 때 자동 가동
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.thresholdRow}>
                                <Text style={styles.thresholdLabel}>임계값 (°C)</Text>
                                <View style={styles.thresholdInput}>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoCoolerThreshold: Math.max(25, settings.autoCoolerThreshold - 1)
                                        })}
                                    >
                                        <Ionicons name="remove" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                    <Text style={styles.thresholdValue}>{settings.autoCoolerThreshold}</Text>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoCoolerThreshold: Math.min(35, settings.autoCoolerThreshold + 1)
                                        })}
                                    >
                                        <Ionicons name="add" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 자동 급이 */}
                        <DeviceToggle
                            icon="restaurant"
                            label="자동 급이"
                            description="설정된 시간에 자동 급이"
                            value={settings.autoFeedingEnabled}
                            onToggle={(v) => updateSettings({ autoFeedingEnabled: v })}
                            color="#a78bfa"
                        />

                        {settings.autoFeedingEnabled && (
                            <View style={styles.feedingTimes}>
                                <Text style={styles.feedingTimesLabel}>급이 시간</Text>
                                <View style={styles.feedingTimesList}>
                                    {settings.autoFeedingTimes.map((time, index) => (
                                        <View key={index} style={styles.feedingTimeItem}>
                                            <Ionicons name="time" size={14} color={colors.primary} />
                                            <Text style={styles.feedingTimeText}>{time}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}
                    </View>
                )}

                {/* 알림 섹션 */}
                {activeSection === 'notifications' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>알림 설정</Text>

                        <DeviceToggle
                            icon="notifications"
                            label="푸시 알림"
                            description="앱 알림 수신"
                            value={settings.enablePushNotifications}
                            onToggle={(v) => updateSettings({ enablePushNotifications: v })}
                            color={colors.primary}
                        />
                        <DeviceToggle
                            icon="warning"
                            label="긴급 알림"
                            description="위험 수치 감지 시 즉시 알림"
                            value={settings.enableEmergencyAlerts}
                            onToggle={(v) => updateSettings({ enableEmergencyAlerts: v })}
                            color={colors.danger}
                        />
                        <DeviceToggle
                            icon="document-text"
                            label="일일 리포트"
                            description="매일 아침 양식장 현황 보고"
                            value={settings.enableDailyReport}
                            onToggle={(v) => updateSettings({ enableDailyReport: v })}
                            color={colors.accent}
                        />

                        <View style={styles.divider} />

                        <Text style={styles.sectionTitle}>디스플레이 설정</Text>

                        <DeviceToggle
                            icon="moon"
                            label="다크 모드"
                            description="어두운 테마 사용"
                            value={settings.darkMode}
                            onToggle={(v) => updateSettings({ darkMode: v })}
                            color="#8b5cf6"
                        />

                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Ionicons name="refresh" size={20} color={colors.primary} />
                                <View style={styles.settingText}>
                                    <Text style={styles.settingLabel}>데이터 갱신 주기</Text>
                                    <Text style={styles.settingDesc}>{settings.refreshInterval}초마다 갱신</Text>
                                </View>
                            </View>
                            <View style={styles.thresholdInput}>
                                <TouchableOpacity
                                    style={styles.thresholdButtonSmall}
                                    onPress={() => updateSettings({
                                        refreshInterval: Math.max(10, settings.refreshInterval - 10)
                                    })}
                                >
                                    <Ionicons name="remove" size={16} color={colors.text.main} />
                                </TouchableOpacity>
                                <Text style={styles.thresholdValueSmall}>{settings.refreshInterval}s</Text>
                                <TouchableOpacity
                                    style={styles.thresholdButtonSmall}
                                    onPress={() => updateSettings({
                                        refreshInterval: Math.min(120, settings.refreshInterval + 10)
                                    })}
                                >
                                    <Ionicons name="add" size={16} color={colors.text.main} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}

                {/* 5년 독립 대비 섹션 */}
                {activeSection === 'independence' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>5년 독립 대비</Text>
                        <Text style={styles.sectionDescription}>
                            남원시 양식장 입주자는 5년 후 독립을 위한 나만의 데이터가 필요합니다.
                        </Text>

                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
                                    <Ionicons name="document-text" size={24} color="#6366F1" />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>양식 표준 매뉴얼</Text>
                                    <Text style={styles.automationDesc}>
                                        1년간 최적 성장 데이터 기반
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.thresholdRow}>
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>수온</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>25°C</Text>
                                    </View>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>pH</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>7.2</Text>
                                    </View>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>DO</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>6.5</Text>
                                    </View>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>FCR</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>2.4</Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: '#6366F1',
                                paddingVertical: spacing.lg,
                                borderRadius: borderRadius.xl,
                                gap: spacing.md,
                                marginTop: spacing.md,
                            }}
                            onPress={() => {
                                Alert.alert(
                                    '📄 문서 생성 중...',
                                    '지난 1년간의 양식 데이터를 분석하고 있습니다.',
                                    [{
                                        text: '확인', onPress: () => {
                                            setTimeout(() => {
                                                Alert.alert(
                                                    '✅ 문서 생성 완료!',
                                                    "지난 1년간의 최적 성장 데이터를 기반으로\n'2026년형 표준 사육 매뉴얼.pdf'\n를 생성했습니다.\n\n포함 내용:\n• 최적 수온: 25°C\n• 최적 pH: 7.2\n• 최적 DO: 6.5 mg/L\n• 권장 급이량: 체중의 3%\n• FCR 목표: 2.4",
                                                    [{ text: '확인' }]
                                                );
                                            }, 1500);
                                        }
                                    }]
                                );
                            }}
                        >
                            <Ionicons name="folder-open" size={20} color="#fff" />
                            <Text style={{ color: '#fff', fontSize: fontSize.md, fontWeight: 'bold' }}>
                                📂 나만의 양식 표준 내보내기
                            </Text>
                        </TouchableOpacity>

                        <View style={[styles.automationCard, { marginTop: spacing.lg }]}>
                            <Text style={[styles.automationTitle, { marginBottom: spacing.sm }]}>📊 데이터 누적 현황</Text>
                            <View style={{ gap: 8 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                    <Text style={styles.automationDesc}>수집기간</Text>
                                    <Text style={{ color: colors.text.main }}>2025.03 ~ 현재</Text>
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                    <Text style={styles.automationDesc}>총 데이터 포인트</Text>
                                    <Text style={{ color: colors.text.main }}>128,450건</Text>
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                    <Text style={styles.automationDesc}>성장 레코드</Text>
                                    <Text style={{ color: colors.accent }}>2배치 완료</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                )}

                {/* 로그 섹션 */}
                {activeSection === 'logs' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>기기 작동 로그</Text>
                        <Text style={styles.sectionDescription}>
                            최근 50개 기록
                        </Text>

                        {deviceLogs.length === 0 ? (
                            <View style={styles.emptyLogs}>
                                <Ionicons name="document-text-outline" size={48} color={colors.text.muted} />
                                <Text style={styles.emptyLogsText}>아직 기록이 없습니다</Text>
                            </View>
                        ) : (
                            deviceLogs.map((log) => (
                                <View key={log.id} style={styles.logItem}>
                                    <View style={[
                                        styles.logIcon,
                                        log.action === ('emergency' as any) && styles.logIconEmergency,
                                        log.action === 'on' && styles.logIconOn,
                                        log.action === 'off' && styles.logIconOff,
                                    ]}>
                                        <Ionicons
                                            name={
                                                log.action === ('emergency' as any) ? 'warning' :
                                                    log.action === 'on' ? 'power' : 'power-outline'
                                            }
                                            size={16}
                                            color={
                                                log.action === ('emergency' as any) ? colors.danger :
                                                    log.action === 'on' ? colors.accent : colors.text.muted
                                            }
                                        />
                                    </View>
                                    <View style={styles.logContent}>
                                        <Text style={styles.logMessage}>{log.message}</Text>
                                        <Text style={styles.logTime}>
                                            {log.timestamp.toLocaleTimeString('ko-KR', {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </Text>
                                    </View>
                                </View>
                            ))
                        )}
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            <BusinessEditModal
                isVisible={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
            />
        </View>
    );
};

// 기기 토글 컴포넌트
interface DeviceToggleProps {
    icon: string;
    label: string;
    description: string;
    value: boolean;
    onToggle: (value: boolean) => void;
    color: string;
}

const DeviceToggle: React.FC<DeviceToggleProps> = ({
    icon, label, description, value, onToggle, color
}) => (
    <View style={styles.deviceToggle}>
        <View style={[styles.deviceIcon, { backgroundColor: `${color}1A` }]}>
            <Ionicons name={icon as any} size={20} color={color} />
        </View>
        <View style={styles.deviceInfo}>
            <Text style={styles.deviceLabel}>{label}</Text>
            <Text style={styles.deviceDesc}>{description}</Text>
        </View>
        <Switch
            value={value}
            onValueChange={onToggle}
            trackColor={{ false: colors.gray[700], true: color }}
            thumbColor={'#ffffff'}
            ios_backgroundColor={colors.gray[700]}
        />
    </View>
);

// CountUp Animation Component (Internal)
const CountUp = ({ end, duration = 2000, suffix = '', decimals = 0, style }: any) => {
    const [value, setValue] = useState(0);

    useEffect(() => {
        const target = Number(end) || 0;
        let start = 0;
        const increment = target / (duration / 16); // 60fps
        const timer = setInterval(() => {
            start += increment;
            if (start >= target) {
                setValue(target);
                clearInterval(timer);
            } else {
                setValue(start);
            }
        }, 16);
        return () => clearInterval(timer);
    }, [end, duration]);

    return (
        <Text style={style}>
            {value.toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}{suffix}
        </Text>
    );
};

// 빠른 액션 버튼 컴포넌트
interface ActionButtonProps {
    icon: string;
    label: string;
    color: string;
    onPress?: () => void;
    isPrimary?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({
    icon, label, color, onPress, isPrimary
}) => (
    <TouchableOpacity
        style={[
            styles.actionButton,
            isPrimary && styles.actionButtonPrimary,
            isPrimary && { borderColor: color }
        ]}
        onPress={onPress}
        activeOpacity={0.8}
    >
        <View style={[styles.actionIconContainer, { backgroundColor: `${color}1A` }]}>
            <Ionicons name={icon as any} size={20} color={color} />
        </View>
        <Text style={[
            styles.actionLabel,
            isPrimary && { color: colors.text.main }
        ]}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.surface.dark,
    },
    header: {
        paddingHorizontal: spacing.xl,
        paddingTop: 60,
        paddingBottom: spacing.lg,
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize['2xl'],
        fontWeight: 'bold',
    },
    headerSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 4,
    },
    sectionTabs: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    sectionTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        gap: spacing.xs,
    },
    sectionTabActive: {
        backgroundColor: `${colors.primary}1A`,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    sectionTabText: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        fontWeight: '500',
    },
    sectionTabTextActive: {
        color: colors.primary,
    },
    content: {
        flex: 1,
        paddingHorizontal: spacing.lg,
    },
    section: {
        marginBottom: spacing.xl,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginBottom: spacing.xs,
    },
    sectionDescription: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.lg,
    },
    emergencyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.danger,
        paddingVertical: spacing.lg,
        borderRadius: borderRadius.xl,
        gap: spacing.md,
        marginBottom: spacing.xl,
    },
    emergencyButtonText: {
        color: '#FEF2F2',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    deviceToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface.card,
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.md,
    },
    deviceIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    deviceInfo: {
        flex: 1,
    },
    deviceLabel: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: '600',
    },
    deviceDesc: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    automationCard: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
    },
    automationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    automationIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    automationInfo: {
        flex: 1,
    },
    automationTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: '600',
    },
    automationDesc: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    thresholdRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.gray[700],
    },
    thresholdLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    thresholdInput: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    thresholdButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.surface.lighter,
        justifyContent: 'center',
        alignItems: 'center',
    },
    thresholdButtonSmall: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.surface.lighter,
        justifyContent: 'center',
        alignItems: 'center',
    },
    thresholdValue: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        minWidth: 40,
        textAlign: 'center',
    },
    thresholdValueSmall: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
        minWidth: 36,
        textAlign: 'center',
    },
    feedingTimes: {
        backgroundColor: colors.surface.card,
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        marginTop: spacing.md,
    },
    feedingTimesLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.sm,
    },
    feedingTimesList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    feedingTimeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.primary}1A`,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        gap: spacing.xs,
    },
    feedingTimeText: {
        color: colors.primary,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    divider: {
        height: 1,
        backgroundColor: colors.gray[700],
        marginVertical: spacing.xl,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface.card,
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.md,
    },
    settingInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    settingText: {

    },
    settingLabel: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: '500',
    },
    settingDesc: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    emptyLogs: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    emptyLogsText: {
        color: colors.text.muted,
        marginTop: spacing.md,
    },
    logItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
    },
    logIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.surface.lighter,
        marginRight: spacing.md,
    },
    logIconEmergency: {
        backgroundColor: `${colors.danger}1A`,
    },
    logIconOn: {
        backgroundColor: `${colors.accent}1A`,
    },
    logIconOff: {
        backgroundColor: colors.surface.lighter,
    },
    logContent: {
        flex: 1,
    },
    logMessage: {
        color: colors.text.main,
        fontSize: fontSize.sm,
    },
    logTime: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },

    // Action Grid Styles
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
    },
    actionButton: {
        width: '47%', // 2 columns
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    actionButtonPrimary: {
        backgroundColor: `${colors.accent}05`, // Very subtle tint
    },
    actionIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        fontWeight: '600',
    },

    // Biz Dashboard Styles
    bizHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
        paddingHorizontal: spacing.sm,
    },
    bizTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    bizTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    bizGrid: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    bizCard: {
        flex: 1,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        justifyContent: 'space-between',
        minHeight: 120, // ensure height match
    },
    bizLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginBottom: spacing.xs,
    },
    bizValue: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    bizValueHighlight: {
        color: colors.primary, // Money color
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    bizBadgeSafe: {
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
        alignSelf: 'flex-start',
        marginTop: spacing.sm,
    },
    bizBadgeTextSafe: {
        color: colors.accent,
        fontSize: 10,
        fontWeight: 'bold',
    },
    fcrRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    bizProgressBg: {
        height: 6,
        backgroundColor: colors.surface.lighter,
        borderRadius: 3,
        marginBottom: spacing.md,
        overflow: 'hidden',
    },
    bizProgressFill: {
        height: '100%',
        backgroundColor: colors.primary,
        borderRadius: 3,
    },
    bizStatusText: {
        color: colors.text.muted,
        fontSize: 10,
        marginTop: spacing.xs,
    },
});

export default SettingsScreen;
