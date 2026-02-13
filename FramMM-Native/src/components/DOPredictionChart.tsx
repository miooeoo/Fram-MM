/**
 * DO 예측 차트 컴포넌트
 * 
 * 새벽 용존산소 급락을 예측하여 점선으로 표시
 * AI 자동 대응 알림 배너 포함
 */

import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    TouchableOpacity,
    Switch,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

// 시간별 DO 데이터 타입
interface DODataPoint {
    time: string;
    hour: number;
    value: number;
    isPredicted: boolean;
}

// 현재 시간 기준 DO 데이터 (모의)
const generateDOData = (): DODataPoint[] => {
    const currentHour = 22; // 오후 10시 시나리오

    return [
        // 실제 측정 데이터 (실선)
        { time: '18:00', hour: 18, value: 7.2, isPredicted: false },
        { time: '19:00', hour: 19, value: 7.0, isPredicted: false },
        { time: '20:00', hour: 20, value: 6.8, isPredicted: false },
        { time: '21:00', hour: 21, value: 6.6, isPredicted: false },
        { time: '22:00', hour: 22, value: 6.5, isPredicted: false },
        // AI 예측 데이터 (점선)
        { time: '23:00', hour: 23, value: 5.8, isPredicted: true },
        { time: '00:00', hour: 0, value: 4.5, isPredicted: true },
        { time: '01:00', hour: 1, value: 3.5, isPredicted: true },
        { time: '02:00', hour: 2, value: 2.8, isPredicted: true },
        { time: '03:00', hour: 3, value: 2.5, isPredicted: true }, // 최저점
        { time: '04:00', hour: 4, value: 3.0, isPredicted: true },
        { time: '05:00', hour: 5, value: 3.5, isPredicted: true },
        { time: '06:00', hour: 6, value: 3.8, isPredicted: true },
    ];
};

const DOPredictionChart: React.FC = () => {
    const [autoResponse, setAutoResponse] = useState(true);
    const [showWarning, setShowWarning] = useState(true);
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(-100)).current;

    const doData = generateDOData();
    const minDO = Math.min(...doData.map(d => d.value));
    const lowestPoint = doData.find(d => d.value === minDO);

    // 위험 임계값
    const DANGER_THRESHOLD = 3.0;
    const WARNING_THRESHOLD = 4.5;

    useEffect(() => {
        // 경고 배너 슬라이드 인
        Animated.timing(slideAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
        }).start();

        // 펄스 애니메이션
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.05,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ])
        );
        pulse.start();

        return () => pulse.stop();
    }, []);

    // 차트 영역 계산
    const chartHeight = 120;
    const chartWidth = 280;
    const maxDO = 8;
    const minDOChart = 0;

    const getY = (value: number) => {
        return chartHeight - ((value - minDOChart) / (maxDO - minDOChart)) * chartHeight;
    };

    const getX = (index: number) => {
        return (index / (doData.length - 1)) * chartWidth;
    };

    // SVG Path 생성
    const actualData = doData.filter(d => !d.isPredicted);
    const predictedData = doData.filter(d => d.isPredicted);

    return (
        <View style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <MaterialCommunityIcons name="chart-line" size={20} color={colors.accent} />
                    <Text style={styles.title}>DO 예측 분석</Text>
                    <View style={styles.aiBadge}>
                        <Text style={styles.aiBadgeText}>AI</Text>
                    </View>
                </View>
                <Text style={styles.subtitle}>BFT 미생물 호흡 패턴 기반</Text>
            </View>

            {/* 차트 영역 */}
            <View style={styles.chartContainer}>
                {/* Y축 라벨 */}
                <View style={styles.yAxis}>
                    <Text style={styles.yLabel}>8.0</Text>
                    <Text style={styles.yLabel}>6.0</Text>
                    <Text style={styles.yLabel}>4.0</Text>
                    <Text style={[styles.yLabel, { color: colors.danger }]}>2.0</Text>
                    <Text style={styles.yLabel}>0</Text>
                </View>

                {/* 차트 본체 */}
                <View style={styles.chart}>
                    {/* 위험 영역 배경 */}
                    <View style={[styles.dangerZone, {
                        top: getY(DANGER_THRESHOLD),
                        height: chartHeight - getY(DANGER_THRESHOLD),
                    }]} />

                    {/* 경고 영역 배경 */}
                    <View style={[styles.warningZone, {
                        top: getY(WARNING_THRESHOLD),
                        height: getY(DANGER_THRESHOLD) - getY(WARNING_THRESHOLD),
                    }]} />

                    {/* 실선 (실제 데이터) */}
                    <View style={styles.linePath}>
                        {actualData.map((point, index) => {
                            const dataIndex = doData.indexOf(point);
                            return (
                                <View
                                    key={point.time}
                                    style={[
                                        styles.dataPoint,
                                        {
                                            left: getX(dataIndex) - 4,
                                            top: getY(point.value) - 4,
                                            backgroundColor: colors.accent,
                                        },
                                    ]}
                                />
                            );
                        })}
                    </View>

                    {/* 점선 (예측 데이터) */}
                    <View style={styles.linePath}>
                        {predictedData.map((point, index) => {
                            const dataIndex = doData.indexOf(point);
                            const isLowest = point.value === minDO;
                            return (
                                <View
                                    key={point.time}
                                    style={[
                                        styles.dataPoint,
                                        styles.predictedPoint,
                                        {
                                            left: getX(dataIndex) - 4,
                                            top: getY(point.value) - 4,
                                            backgroundColor: point.value <= DANGER_THRESHOLD
                                                ? colors.danger
                                                : point.value <= WARNING_THRESHOLD
                                                    ? colors.warning
                                                    : '#6366F1',
                                        },
                                        isLowest && styles.lowestPoint,
                                    ]}
                                >
                                    {isLowest && (
                                        <View style={styles.lowestLabel}>
                                            <Text style={styles.lowestText}>최저 {point.value}</Text>
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </View>

                    {/* 현재 시간 표시선 */}
                    <View style={[styles.currentTimeLine, { left: getX(4) }]}>
                        <View style={styles.currentTimeMarker} />
                        <Text style={styles.currentTimeText}>현재</Text>
                    </View>
                </View>
            </View>

            {/* X축 라벨 */}
            <View style={styles.xAxis}>
                <Text style={styles.xLabel}>18시</Text>
                <Text style={styles.xLabel}>22시</Text>
                <Text style={[styles.xLabel, { color: colors.danger }]}>03시</Text>
                <Text style={styles.xLabel}>06시</Text>
            </View>

            {/* 범례 */}
            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendLine, { backgroundColor: colors.accent }]} />
                    <Text style={styles.legendText}>실측값</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendLine, styles.legendDashed]} />
                    <Text style={styles.legendText}>AI 예측</Text>
                </View>
            </View>

            {/* AI 경고 배너 */}
            {showWarning && (
                <Animated.View
                    style={[
                        styles.warningBanner,
                        {
                            transform: [
                                { translateY: slideAnim },
                                { scale: pulseAnim }
                            ]
                        }
                    ]}
                >
                    <View style={styles.warningIcon}>
                        <Ionicons name="moon" size={20} color="#1E3A5F" />
                    </View>
                    <View style={styles.warningContent}>
                        <Text style={styles.warningTitle}>
                            🌙 새벽 {lowestPoint?.time} 산소 부족 예상!
                        </Text>
                        <Text style={styles.warningSubtitle}>
                            예측 DO: {lowestPoint?.value} mg/L (위험)
                        </Text>
                    </View>
                    <TouchableOpacity
                        style={styles.dismissButton}
                        onPress={() => setShowWarning(false)}
                    >
                        <Ionicons name="close" size={16} color="rgba(30,58,95,0.5)" />
                    </TouchableOpacity>
                </Animated.View>
            )}

            {/* 자동 대응 토글 */}
            <View style={styles.autoResponseRow}>
                <View style={styles.autoResponseInfo}>
                    <Ionicons name="flash" size={18} color={autoResponse ? colors.accent : colors.text.muted} />
                    <Text style={styles.autoResponseText}>AI 자동 폭기 조절</Text>
                </View>
                <Switch
                    value={autoResponse}
                    onValueChange={setAutoResponse}
                    trackColor={{ false: colors.gray[700], true: colors.accent }}
                    thumbColor={autoResponse ? '#fff' : colors.gray[400]}
                />
            </View>

            {autoResponse && (
                <View style={styles.autoResponseStatus}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
                    <Text style={styles.autoResponseStatusText}>
                        23시부터 폭기량 자동 증가 예약됨
                    </Text>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginHorizontal: spacing.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    header: {
        marginBottom: spacing.md,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    title: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    aiBadge: {
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    aiBadgeText: {
        color: '#6366F1',
        fontSize: fontSize.xs,
        fontWeight: 'bold',
    },
    subtitle: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 4,
    },
    chartContainer: {
        flexDirection: 'row',
        height: 140,
        marginBottom: spacing.sm,
    },
    yAxis: {
        width: 30,
        justifyContent: 'space-between',
        paddingVertical: 5,
    },
    yLabel: {
        color: colors.text.muted,
        fontSize: 10,
        textAlign: 'right',
    },
    chart: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderRadius: borderRadius.md,
        position: 'relative',
        overflow: 'hidden',
    },
    dangerZone: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
    },
    warningZone: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
    },
    linePath: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    dataPoint: {
        position: 'absolute',
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    predictedPoint: {
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.5)',
        borderStyle: 'dashed',
    },
    lowestPoint: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginLeft: -2,
        marginTop: -2,
    },
    lowestLabel: {
        position: 'absolute',
        top: -20,
        left: -15,
        backgroundColor: colors.danger,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    lowestText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: 'bold',
    },
    currentTimeLine: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 2,
        backgroundColor: colors.accent,
        alignItems: 'center',
    },
    currentTimeMarker: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.accent,
        marginTop: -4,
    },
    currentTimeText: {
        color: colors.accent,
        fontSize: 8,
        fontWeight: 'bold',
        marginTop: 4,
    },
    xAxis: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 30,
        marginBottom: spacing.md,
    },
    xLabel: {
        color: colors.text.muted,
        fontSize: 10,
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: spacing.xl,
        marginBottom: spacing.md,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    legendLine: {
        width: 20,
        height: 3,
        borderRadius: 2,
    },
    legendDashed: {
        backgroundColor: '#6366F1',
        borderStyle: 'dashed',
    },
    legendText: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
    },
    warningBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FCD34D',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    warningIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(30,58,95,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    warningContent: {
        flex: 1,
        marginLeft: spacing.md,
    },
    warningTitle: {
        color: '#1E3A5F',
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },
    warningSubtitle: {
        color: '#78350F',
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    dismissButton: {
        padding: spacing.sm,
    },
    autoResponseRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.surface.lighter,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
    },
    autoResponseInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    autoResponseText: {
        color: colors.text.main,
        fontSize: fontSize.sm,
    },
    autoResponseStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginTop: spacing.sm,
        paddingHorizontal: spacing.sm,
    },
    autoResponseStatusText: {
        color: colors.accent,
        fontSize: fontSize.xs,
    },
});

export default DOPredictionChart;
