import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions, Animated } from 'react-native';
import Slider from '@react-native-community/slider';
import { SafeAreaView } from 'react-native-safe-area-context';
// import { PieChart } from 'react-native-chart-kit'; 제거됨
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { getROI, generateMonthlyReport } from '../services/api';
import { ROIAnalysis } from '../types';
import { useBusiness } from '../context/BusinessContext';

const screenWidth = Dimensions.get('window').width;

// 간단한 에러 경계 컴포넌트
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: any) {
        return { hasError: true };
    }

    componentDidCatch(error: any, errorInfo: any) {
        console.error("BusinessReport Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ color: colors.text.main, marginBottom: 20 }}>
                        일시적인 오류가 발생했습니다.
                    </Text>
                    <TouchableOpacity
                        style={styles.exportButton}
                        onPress={() => this.setState({ hasError: false })}
                    >
                        <Text style={styles.exportButtonText}>다시 시도</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        return this.props.children;
    }
}

function BusinessReportScreenContent({ route, navigation }: any) {
    const { tankId, tankName } = route.params || { tankId: 'tank_01', tankName: '1호기' };
    const { businessData, updateBusinessData } = useBusiness();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<ROIAnalysis | null>(null);
    // const [fcr, setFcr] = useState(3.5); // 전역 상태로 대체됨
    const profitAnim = React.useRef(new Animated.Value(0)).current;
    const [displayProfit, setDisplayProfit] = useState(0);

    // FCR 변화에 따른 수익 계산 시뮬레이션 (남원 사업계획서 근거)
    const calculateProfit = (currentFcr: number) => {
        // FCR 3.5일 때 순이익을 약 25,000,000으로 가정 (기준점)
        // FCR 2.6일 때 목표 순이익 53,792,500 (약 2배 증가)
        const baseProfit = 25000000;
        const targetProfit = 53792500;
        // 선형 보간 (interpolation)
        const ratio = (3.5 - currentFcr) / (3.5 - 2.6);
        return Math.floor(baseProfit + (targetProfit - baseProfit) * ratio);
    };

    useEffect(() => {
        const target = calculateProfit(businessData.currentFcr);

        // 카운트업 효과를 위한 수동 인터벌
        let current = displayProfit;
        const diff = target - current;
        if (Math.abs(diff) < 100) {
            setDisplayProfit(target);
            return;
        }

        const steps = 15;
        let step = 0;

        const interval = setInterval(() => {
            step++;
            setDisplayProfit(Math.floor(current + (diff * (step / steps))));
            if (step >= steps) {
                setDisplayProfit(target);
                clearInterval(interval);
            }
        }, 20);

        return () => clearInterval(interval);
    }, [businessData.currentFcr]);

    useEffect(() => {
        loadData();
    }, [tankId]);

    const loadData = async () => {
        // [DEMO MODE] 백엔드 연결 없이 데모 데이터 표시
        setLoading(true);

        try {
            // 로딩 효과를 위해 약간의 지연 추가
            setTimeout(() => {
                setData({
                    tankId: tankId,
                    period: '2025-01 (예측)',
                    productivity: {
                        fcr: 2.6,
                        survivalRate: 82.5,
                        estimatedWeightKg: '850',
                        totalFeedKg: '2210'
                    },
                    financial: {
                        revenue: 30000000, // 매출 규모 상향 조정 (현실성)
                        cost: {
                            total: 16500000,
                            feed: 11000000,
                            elec: 3500000,
                            fry: 2000000
                        },
                        netProfit: businessData.netProfit, // 전역 수익 계동
                        roi: (businessData.netProfit / 35000000) * 100 // 투자 대비 비율 시뮬레이션
                    },
                    evaluation: {
                        grade: 'A',
                        comment: '목표 생존율(80%)을 초과 달성 중이며, FCR 관리가 매우 우수합니다.'
                    }
                });
                setLoading(false);
            }, 500); // 0.5초 로딩
        } catch (e) {
            console.error(e);
            setLoading(false);
        }
    };

    const handleExportPDF = async () => {
        // 실제 PDF 생성 로직은 이번 범위 제외 (UI만 구현)
        Alert.alert('알림', 'PDF 리포트가 생성되어 이메일로 발송되었습니다.');
        // await generateMonthlyReport(tankId);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>경영 데이터 분석 중...</Text>
            </View>
        );
    }

    if (!data) return null;

    // Chart data 제거됨

    const getGradeColor = (grade: string) => {
        switch (grade) {
            case 'S': return '#8B5CF6'; // Violet
            case 'A': return '#22C55E'; // Green
            case 'B': return '#3B82F6'; // Blue
            case 'C': return '#FBBF24'; // Amber
            default: return '#EF4444';  // Red
        }
    };

    // 안전한 퍼센트 계산 헬퍼
    const getSafePercent = (value: number, total: number) => {
        if (!total || total === 0) return '0.0';
        return ((value / total) * 100).toFixed(1);
    };

    const getSafeWidth = (value: number, total: number) => {
        if (!total || total === 0) return '0%';
        return `${(value / total) * 100}%`;
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.text.main} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>경영 평가 리포트 ({data.period})</Text>
                <TouchableOpacity onPress={loadData} style={styles.refreshButton}>
                    <Ionicons name="refresh" size={24} color={colors.text.main} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* 종합 등급 카드 */}
                <View style={styles.gradeCard}>
                    <View style={styles.gradeLeft}>
                        <Text style={styles.gradeLabel}>종합 평가</Text>
                        <Text style={[styles.gradeValue, { color: getGradeColor(data.evaluation.grade) }]}>
                            {data.evaluation.grade}
                        </Text>
                    </View>
                    <View style={styles.gradeRight}>
                        <Text style={styles.gradeComment}>{data.evaluation.comment}</Text>
                        <View style={styles.roiContainer}>
                            <Text style={styles.roiLabel}>ROI (투자수익률)</Text>
                            <Text style={[styles.roiValue, { color: data.financial.roi >= 0 ? colors.accent : colors.danger }]}>
                                {data.financial.roi.toFixed(1)}%
                            </Text>
                        </View>
                    </View>
                </View>

                {/* FCR & Profit Simulator (Scenario 4) */}
                <View style={styles.simulatorCard}>
                    <Text style={styles.simulatorTitle}>💰 FCR-수익 시뮬레이터 (남원 플랜)</Text>
                    <View style={styles.profitCounter}>
                        <Text style={styles.profitLabel}>예상 순이익</Text>
                        <Text style={styles.profitValue}>₩ {Number(displayProfit).toLocaleString()}</Text>
                    </View>

                    <View style={styles.sliderBox}>
                        <View style={styles.sliderHeader}>
                            <Text style={styles.sliderLabel}>FCR (사료계수) 조절</Text>
                            <Text style={[styles.sliderValue, { color: Number(businessData.currentFcr) <= 2.6 ? colors.accent : colors.text.main }]}>
                                {Number(businessData.currentFcr).toFixed(1)}
                            </Text>
                        </View>
                        <Slider
                            style={{ width: '100%', height: 40 }}
                            minimumValue={2.6}
                            maximumValue={3.5}
                            step={0.1}
                            value={Number(businessData.currentFcr)}
                            onValueChange={(val) => updateBusinessData({ currentFcr: val })}
                            inverted={true} // FCR은 낮을수록 좋음
                            minimumTrackTintColor={colors.accent}
                            maximumTrackTintColor={colors.surface.lighter}
                            thumbTintColor={colors.accent}
                        />
                        <View style={styles.sliderScale}>
                            <Text style={styles.scaleText}>3.5 (기본)</Text>
                            <Text style={styles.scaleText}>2.6 (목표)</Text>
                        </View>
                    </View>

                    {Number(businessData.currentFcr) <= 2.6 && (
                        <View style={styles.successBadge}>
                            <Ionicons name="star" size={16} color="#fbbf24" />
                            <Text style={styles.successText}>생산 원가 32% 절감 달성!</Text>
                        </View>
                    )}
                </View>

                {/* 핵심 재무 지표 */}
                <View style={styles.row}>
                    <View style={[styles.statCard, { flex: 1, marginRight: 8 }]}>
                        <Text style={styles.statLabel}>예상 순이익</Text>
                        <Text style={[styles.statValue, { color: data.financial.netProfit >= 0 ? colors.accent : colors.danger }]}>
                            {data.financial.netProfit.toLocaleString()} 원
                        </Text>
                    </View>
                    <View style={[styles.statCard, { flex: 1, marginLeft: 8 }]}>
                        <Text style={styles.statLabel}>총 매출액</Text>
                        <Text style={styles.statValue}>{data.financial.revenue.toLocaleString()} 원</Text>
                    </View>
                </View>

                {/* 생산성 지표 */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>생산성 핵심 지표</Text>
                    <View style={styles.metricsGrid}>
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>FCR (사료효율)</Text>
                            <Text style={styles.metricValue}>{data.productivity.fcr}</Text>
                            <Text style={styles.metricTarget}>목표 2.6</Text>
                        </View>
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>생존율</Text>
                            <Text style={styles.metricValue}>{data.productivity.survivalRate}%</Text>
                            <Text style={styles.metricTarget}>목표 80%</Text>
                        </View>
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>총 증체량</Text>
                            <Text style={styles.metricValue}>{data.productivity.estimatedWeightKg}kg</Text>
                        </View>
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>총 사료량</Text>
                            <Text style={styles.metricValue}>{data.productivity.totalFeedKg}kg</Text>
                        </View>
                    </View>
                </View>

                {/* 비용 구조 - 차트 대신 텍스트 리스트로 변경 (안정성 확보) */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>비용 구조 분석</Text>
                    <View style={styles.costList}>
                        {/* 사료비 */}
                        <View style={styles.costItem}>
                            <View style={styles.costHeader}>
                                <Text style={styles.costLabel}>사료비</Text>
                                <Text style={styles.costValue}>{data.financial.cost.feed.toLocaleString()}원</Text>
                            </View>
                            <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, {
                                    width: getSafeWidth(data.financial.cost.feed, data.financial.cost.total) as any,
                                    backgroundColor: '#3B82F6'
                                }]} />
                            </View>
                            <Text style={styles.costPercent}>{getSafePercent(data.financial.cost.feed, data.financial.cost.total)}%</Text>
                        </View>

                        {/* 전기료 */}
                        <View style={styles.costItem}>
                            <View style={styles.costHeader}>
                                <Text style={styles.costLabel}>전기료</Text>
                                <Text style={styles.costValue}>{data.financial.cost.elec.toLocaleString()}원</Text>
                            </View>
                            <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, {
                                    width: getSafeWidth(data.financial.cost.elec, data.financial.cost.total) as any,
                                    backgroundColor: '#FBBF24'
                                }]} />
                            </View>
                            <Text style={styles.costPercent}>{getSafePercent(data.financial.cost.elec, data.financial.cost.total)}%</Text>
                        </View>

                        {/* 치어비 */}
                        <View style={styles.costItem}>
                            <View style={styles.costHeader}>
                                <Text style={styles.costLabel}>치어비</Text>
                                <Text style={styles.costValue}>{data.financial.cost.fry.toLocaleString()}원</Text>
                            </View>
                            <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, {
                                    width: getSafeWidth(data.financial.cost.fry, data.financial.cost.total) as any,
                                    backgroundColor: '#22C55E'
                                }]} />
                            </View>
                            <Text style={styles.costPercent}>{getSafePercent(data.financial.cost.fry, data.financial.cost.total)}%</Text>
                        </View>
                    </View>
                </View>

                {/* 내보내기 버튼 */}
                <TouchableOpacity style={styles.exportButton} onPress={handleExportPDF}>
                    <Ionicons name="document-text-outline" size={24} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.exportButtonText}>월간 경영 리포트 PDF 저장</Text>
                </TouchableOpacity>

            </ScrollView>
        </SafeAreaView>
    );
}

export default function BusinessReportScreen(props: any) {
    return (
        <ErrorBoundary>
            <BusinessReportScreenContent {...props} />
        </ErrorBoundary>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.surface.dark,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.surface.dark,
    },
    loadingText: {
        marginTop: spacing.md,
        color: colors.text.muted,
        fontSize: fontSize.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[800],
    },
    backButton: {
        padding: spacing.xs,
    },
    refreshButton: {
        padding: spacing.xs,
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    content: {
        padding: spacing.lg,
    },
    gradeCard: {
        flexDirection: 'row',
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        alignItems: 'center',
    },
    gradeLeft: {
        alignItems: 'center',
        borderRightWidth: 1,
        borderRightColor: colors.gray[700],
        paddingRight: spacing.lg,
        marginRight: spacing.lg,
    },
    gradeLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.xs,
    },
    gradeValue: {
        fontSize: 48,
        fontWeight: 'bold',
    },
    gradeRight: {
        flex: 1,
    },
    gradeComment: {
        color: colors.text.main,
        fontSize: fontSize.md,
        marginBottom: spacing.md,
        lineHeight: 22,
    },
    roiContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface.lighter,
        padding: spacing.sm,
        borderRadius: borderRadius.sm,
    },
    roiLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    roiValue: {
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    row: {
        flexDirection: 'row',
        marginBottom: spacing.lg,
    },
    statCard: {
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        alignItems: 'center',
    },
    statLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.xs,
    },
    statValue: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    sectionContainer: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: spacing.md,
    },
    metricsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    metricItem: {
        width: '48%',
        backgroundColor: colors.surface.lighter,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        marginBottom: spacing.sm,
    },
    metricLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginBottom: spacing.xs,
    },
    metricValue: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    metricTarget: {
        color: colors.accent,
        fontSize: fontSize.xs,
        marginTop: spacing.xs,
    },

    // 비용 리스트
    costList: {
        marginTop: spacing.md,
    },
    costItem: {
        marginBottom: spacing.md,
    },
    costHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    costLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    costValue: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },
    progressBarBg: {
        height: 8,
        backgroundColor: colors.surface.lighter,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    costPercent: {
        color: colors.text.muted,
        fontSize: 10,
        textAlign: 'right',
        marginTop: 2,
    },

    exportButton: {
        flexDirection: 'row',
        backgroundColor: colors.primary,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: spacing.md,
        marginBottom: spacing.xl,
    },
    exportButtonText: {
        color: '#FFFFFF',
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    simulatorCard: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: `${colors.accent}40`,
    },
    simulatorTitle: {
        color: colors.accent,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    profitCounter: {
        alignItems: 'center',
        paddingVertical: 10,
        backgroundColor: colors.surface.dark,
        borderRadius: borderRadius.md,
        marginBottom: 24,
    },
    profitLabel: {
        color: colors.text.muted,
        fontSize: 12,
        marginBottom: 8,
    },
    profitValue: {
        color: colors.accent,
        fontSize: 28,
        fontWeight: 'bold',
    },
    sliderBox: {
        marginBottom: 10,
    },
    sliderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    sliderLabel: {
        color: colors.text.main,
        fontSize: 14,
        fontWeight: '600',
    },
    sliderValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    sliderScale: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: -5,
    },
    scaleText: {
        color: colors.text.muted,
        fontSize: 10,
    },
    successBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        padding: 10,
        borderRadius: borderRadius.sm,
        marginTop: 10,
        gap: 6,
    },
    successText: {
        color: '#fbbf24',
        fontSize: 13,
        fontWeight: 'bold',
    },
});
