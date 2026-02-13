import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors, spacing, borderRadius, fontSize } from '../../theme';
import { parseNumber } from '../../utils/numberUtils';

interface InsightCardProps {
    calculatedFcr: number | null;
    avgWeight: string;
    targetWeight: string;
    daysRemaining: number;
    confidence: number;
    predictionText: string;
    growthRate: number;
}

/**
 * AI 인사이트 카드 - FBM (Fogg Behavior Model) 기반 리팩토링
 * 
 * 핵심 원칙:
 * - Motivation (Hope): 목표 달성 시 글로우 그라데이션으로 성취감 유도
 * - Ability: AI 페르소나로 신뢰감 구축
 * - Trigger: 진행률에 따른 시각적 피드백
 */
const InsightCard: React.FC<InsightCardProps> = ({
    calculatedFcr,
    avgWeight,
    targetWeight,
    daysRemaining,
    confidence,
    predictionText,
    growthRate,
}) => {
    const barHeights = [30, 45, 40, 55, 60, 50, 75, 80, 70, 85, 90, 100];
    const progress = Math.min(100, Math.max(0, Math.floor((parseNumber(avgWeight) / parseNumber(targetWeight)) * 100)));
    const strokeDasharray = [Math.min(100, Math.max(0, (parseNumber(avgWeight) / parseNumber(targetWeight)) * 100)), 100];

    // 높은 정확도일 때 성공 상태
    const isOnTrack = confidence >= 95;
    const isNearComplete = progress >= 80;

    // 바 차트 애니메이션 값들
    const barAnimValues = useRef(barHeights.map(() => new Animated.Value(0))).current;

    // 글로우 펄스 애니메이션
    const glowAnim = useRef(new Animated.Value(0.3)).current;

    // 컴포넌트 마운트 시 바 차트 애니메이션 실행
    useEffect(() => {
        const animations = barAnimValues.map((anim, index) =>
            Animated.timing(anim, {
                toValue: barHeights[index],
                duration: 600,
                delay: index * 50,
                useNativeDriver: false,
            })
        );

        Animated.stagger(50, animations).start();

        // 성공 상태일 때 글로우 펄스
        if (isOnTrack) {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(glowAnim, {
                        toValue: 0.6,
                        duration: 1500,
                        useNativeDriver: false,
                    }),
                    Animated.timing(glowAnim, {
                        toValue: 0.3,
                        duration: 1500,
                        useNativeDriver: false,
                    }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        }
    }, [isOnTrack]);

    // 진행률에 따른 색상 결정
    const getProgressColor = () => {
        if (isOnTrack && isNearComplete) return colors.accent; // Green glow
        if (progress >= 50) return colors.primary;
        return colors.warning;
    };

    const progressColor = getProgressColor();

    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>실시간 AI 분석</Text>
            <View style={[
                styles.insightCard,
                isOnTrack && styles.insightCardSuccess
            ]}>
                {/* 성공 상태 글로우 배경 */}
                {isOnTrack && (
                    <Animated.View
                        style={[
                            styles.successGlow,
                            { opacity: glowAnim }
                        ]}
                    />
                )}

                <View style={styles.insightBlur} />

                <View style={styles.insightContent}>
                    <View style={styles.insightHeader}>
                        <View>
                            <Text style={styles.insightTitle}>출하 예측</Text>
                            <Text style={styles.insightSubtitle}>
                                {calculatedFcr ? '계측 데이터 기반 정밀 분석' : '설정값 기반 분석'}
                            </Text>
                        </View>
                        <View style={[
                            styles.iconContainer,
                            isOnTrack && styles.iconContainerSuccess
                        ]}>
                            <Ionicons
                                name={isOnTrack ? "checkmark-circle" : "bulb"}
                                size={24}
                                color={isOnTrack ? colors.accent : colors.primary}
                            />
                        </View>
                    </View>

                    <View style={styles.insightStats}>
                        {/* Circular Progress - 그라데이션 적용 */}
                        <View style={styles.circularProgress}>
                            <Svg width={96} height={96} viewBox="0 0 36 36">
                                <Defs>
                                    <LinearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <Stop offset="0%" stopColor={progressColor} stopOpacity="1" />
                                        <Stop offset="100%" stopColor={isOnTrack ? "#22D3EE" : colors.primary} stopOpacity="1" />
                                    </LinearGradient>
                                </Defs>
                                <Path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke={colors.gray[700]}
                                    strokeWidth="3"
                                    strokeDasharray={[100, 100]}
                                />
                                <Path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="url(#progressGradient)"
                                    strokeWidth="3"
                                    strokeDasharray={strokeDasharray}
                                    strokeLinecap="round"
                                    transform="rotate(-90 18 18)"
                                />
                            </Svg>
                            <View style={styles.progressText}>
                                <Text style={[
                                    styles.progressValue,
                                    isOnTrack && styles.progressValueSuccess
                                ]}>{progress}%</Text>
                            </View>
                            {/* 성공 상태 글로우 링 */}
                            {isOnTrack && (
                                <Animated.View
                                    style={[
                                        styles.progressGlowRing,
                                        { opacity: glowAnim }
                                    ]}
                                />
                            )}
                        </View>

                        <View style={styles.insightInfo}>
                            <Text style={styles.daysText}>{daysRemaining.toLocaleString()}일</Text>
                            <Text style={styles.daysLabel}>뒤 출하 목표 도달</Text>
                            <View style={[
                                styles.confidenceBadge,
                                isOnTrack && styles.confidenceBadgeSuccess
                            ]}>
                                <Ionicons
                                    name={isOnTrack ? "shield-checkmark" : "analytics"}
                                    size={12}
                                    color={isOnTrack ? colors.accent : colors.primary}
                                />
                                <Text style={[
                                    styles.confidenceText,
                                    isOnTrack && styles.confidenceTextSuccess
                                ]}>정확도 {confidence}%</Text>
                            </View>
                        </View>
                    </View>

                    {/* AI 페르소나 - Farm Guardian 스타일 */}
                    <View style={styles.aiPersonaSection}>
                        <View style={styles.aiAvatar}>
                            <View style={styles.aiAvatarInner}>
                                <Ionicons name="fish" size={24} color={colors.primary} />
                            </View>
                            <View style={styles.aiOnlineIndicator} />
                        </View>
                        <View style={styles.aiBubble}>
                            <View style={styles.aiBubbleArrow} />
                            <View style={styles.aiHeader}>
                                <Text style={styles.aiName}>물오름 AI</Text>
                                <View style={styles.aiStatusBadge}>
                                    <Text style={styles.aiStatusText}>분석 완료</Text>
                                </View>
                            </View>
                            <Text style={styles.aiMessage}>
                                {predictionText}
                            </Text>
                            {isOnTrack && (
                                <View style={styles.aiSuccessMessage}>
                                    <Ionicons name="sparkles" size={14} color={colors.accent} />
                                    <Text style={styles.aiSuccessText}>
                                        순조로운 성장세입니다! 계속 유지하세요.
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* 애니메이션 바 차트 */}
                    <View style={styles.barChartSection}>
                        <View style={styles.barChartHeader}>
                            <Text style={styles.barChartLabel}>성장 추이 (30일)</Text>
                            <View style={[
                                styles.growthBadge,
                                isOnTrack && styles.growthBadgeSuccess
                            ]}>
                                <Ionicons name="trending-up" size={12} color={isOnTrack ? colors.accent : colors.primary} />
                                <Text style={[
                                    styles.barChartValue,
                                    isOnTrack && styles.barChartValueSuccess
                                ]}>+{growthRate}g/일</Text>
                            </View>
                        </View>
                        <View style={styles.barChart}>
                            {barHeights.map((h, i) => (
                                <Animated.View
                                    key={i}
                                    style={[
                                        styles.bar,
                                        {
                                            height: barAnimValues[i].interpolate({
                                                inputRange: [0, 100],
                                                outputRange: ['0%', '100%'],
                                            })
                                        },
                                        i === 11 && (isOnTrack ? styles.barHighlightSuccess : styles.barHighlight),
                                    ]}
                                />
                            ))}
                        </View>
                    </View>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    section: {
        marginBottom: spacing.xl,
        marginTop: spacing.md,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginBottom: spacing.md,
    },
    insightCard: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.gray[700],
        position: 'relative',
    },
    insightCardSuccess: {
        borderColor: `${colors.accent}4D`,
    },
    successGlow: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.accent,
    },
    insightBlur: {
        position: 'absolute',
        top: -40,
        right: -40,
        width: 128,
        height: 128,
        backgroundColor: `${colors.primary}33`,
        borderRadius: 64,
    },
    insightContent: {
        padding: spacing.xl,
    },
    insightHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: `${colors.primary}1A`,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconContainerSuccess: {
        backgroundColor: `${colors.accent}1A`,
    },
    insightTitle: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    insightSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 4,
    },
    insightStats: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.xl,
        gap: spacing.xxl,
    },
    circularProgress: {
        width: 96,
        height: 96,
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressGlowRing: {
        position: 'absolute',
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: colors.accent,
    },
    progressText: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressValue: {
        color: colors.text.main,
        fontSize: fontSize['2xl'],
        fontWeight: 'bold',
    },
    progressValueSuccess: {
        color: colors.accent,
    },
    insightInfo: {
        flex: 1,
    },
    daysText: {
        color: colors.text.main,
        fontSize: fontSize['3xl'],
        fontWeight: 'bold',
    },
    daysLabel: {
        color: '#60A5FA',
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    confidenceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        gap: spacing.xs,
        backgroundColor: `${colors.primary}1A`,
        alignSelf: 'flex-start',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
    },
    confidenceBadgeSuccess: {
        backgroundColor: `${colors.accent}1A`,
    },
    confidenceText: {
        color: colors.primary,
        fontSize: fontSize.xs,
        fontWeight: '600',
    },
    confidenceTextSuccess: {
        color: colors.accent,
    },

    // AI 페르소나 스타일
    aiPersonaSection: {
        flexDirection: 'row',
        marginTop: spacing.xl,
        alignItems: 'flex-start',
    },
    aiAvatar: {
        position: 'relative',
        marginRight: spacing.md,
    },
    aiAvatarInner: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: `${colors.primary}1A`,
        borderWidth: 2,
        borderColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    aiOnlineIndicator: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: colors.accent,
        borderWidth: 2,
        borderColor: colors.surface.card,
    },
    aiBubble: {
        flex: 1,
        backgroundColor: colors.surface.lighter,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        position: 'relative',
    },
    aiBubbleArrow: {
        position: 'absolute',
        top: 16,
        left: -8,
        width: 0,
        height: 0,
        borderTopWidth: 8,
        borderBottomWidth: 8,
        borderRightWidth: 8,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderRightColor: colors.surface.lighter,
    },
    aiHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
    },
    aiName: {
        color: colors.primary,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },
    aiStatusBadge: {
        backgroundColor: `${colors.accent}1A`,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    aiStatusText: {
        color: colors.accent,
        fontSize: 10,
        fontWeight: 'bold',
    },
    aiMessage: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        lineHeight: 22,
    },
    aiSuccessMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        backgroundColor: `${colors.accent}1A`,
        padding: spacing.sm,
        borderRadius: borderRadius.md,
        gap: spacing.xs,
    },
    aiSuccessText: {
        color: colors.accent,
        fontSize: fontSize.xs,
        fontWeight: '500',
    },

    // 바 차트 스타일
    barChartSection: {
        marginTop: spacing.xl,
        paddingTop: spacing.lg,
        borderTopWidth: 1,
        borderTopColor: `${colors.gray[700]}80`,
    },
    barChartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    barChartLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    growthBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: `${colors.primary}1A`,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
    },
    growthBadgeSuccess: {
        backgroundColor: `${colors.accent}1A`,
    },
    barChartValue: {
        color: colors.primary,
        fontSize: fontSize.xs,
        fontWeight: 'bold',
    },
    barChartValueSuccess: {
        color: colors.accent,
    },
    barChart: {
        height: 80,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 6,
    },
    bar: {
        flex: 1,
        backgroundColor: `${colors.primary}4D`,
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
        minHeight: 4,
    },
    barHighlight: {
        backgroundColor: colors.primary,
    },
    barHighlightSuccess: {
        backgroundColor: colors.accent,
    },
});

export default InsightCard;
