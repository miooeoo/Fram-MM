import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

const screenWidth = Dimensions.get('window').width;

export default function ChemistrySimulator() {
    const [ph, setPh] = useState(7.5);
    const [ammonia, setAmmonia] = useState(1.5); // Total Ammonia
    const [toxicity, setToxicity] = useState(0);

    // pH와 암모니아 농도에 따른 비이온화 암모니아(독성) 계산
    // 공식 (간소화): 독성 비율 ≈ 10^(pH - pKa + 온도보정)
    // 여기서는 보여주기식 연출을 위해 pH 변화에 따른 지수적 증가를 시각화
    useEffect(() => {
        // pH 7.0 기준 독성 계수 계산 (가상의 시뮬레이션 로직)
        // pH가 1 증가할 때마다 독성이 약 10배 증가하는 경향 반영 (실제 화학식 모사)
        const baseFactor = Math.pow(10, ph - 7.0);
        // 실제 독성 농도 (NH3) = 총 암모니아 * 비율
        // 데모용 스케일링: 가시성을 위해 조정된 계수 사용
        const calculatedToxicity = (ammonia * baseFactor * 0.01).toFixed(3);
        setToxicity(parseFloat(calculatedToxicity));
    }, [ph, ammonia]);

    // 독성 레벨에 따른 색상 및 상태 메시지
    const getStatus = () => {
        if (toxicity < 0.02) return { color: colors.accent, text: '안전 (Safe)', icon: 'checkmark-circle' };
        if (toxicity < 0.05) return { color: colors.warning, text: '주의 (Warning)', icon: 'alert-circle' };
        return { color: colors.danger, text: '위험 (Critical)', icon: 'warning' };
    };

    const status = getStatus();
    const toxicityPercent = Math.min(100, (toxicity / 0.1) * 100); // 0.1ppm을 100%로 표시

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <Ionicons name="flask" size={20} color={colors.primary} />
                    <Text style={styles.title}>수질 화학 시뮬레이터</Text>
                </View>
                <Text style={styles.subtitle}>pH와 암모니아 독성의 상관관계</Text>
            </View>

            <View style={styles.content}>
                {/* Result Gauge */}
                <View style={styles.gaugeContainer}>
                    <View style={styles.gaugeHeader}>
                        <Text style={styles.gaugeLabel}>암모니아 독성 (NH3)</Text>
                        <View style={[styles.statusBadge, { backgroundColor: `${status.color}20` }]}>
                            <Ionicons name={status.icon as any} size={14} color={status.color} />
                            <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
                        </View>
                    </View>

                    <View style={styles.gaugeBarBg}>
                        <View style={[
                            styles.gaugeBarFill,
                            {
                                width: `${toxicityPercent}%`,
                                backgroundColor: status.color,
                            }
                        ]} />
                    </View>
                    <View style={styles.gaugeValueContainer}>
                        <Text style={[styles.gaugeValue, { color: status.color }]}>{toxicity} ppm</Text>
                        <Text style={styles.gaugeRef}>임계치: 0.05 ppm</Text>
                    </View>
                </View>

                {/* Controls */}
                <View style={styles.controls}>
                    <View style={styles.controlItem}>
                        <View style={styles.controlHeader}>
                            <Text style={styles.controlLabel}>pH 농도</Text>
                            <Text style={styles.controlValue}>{ph.toFixed(1)}</Text>
                        </View>
                        <Slider
                            style={{ width: '100%', height: 40 }}
                            minimumValue={6.0}
                            maximumValue={9.0}
                            step={0.1}
                            value={ph}
                            onValueChange={setPh}
                            minimumTrackTintColor={colors.primary}
                            maximumTrackTintColor={colors.surface.lighter}
                            thumbTintColor={colors.text.main}
                        />
                        <View style={styles.scaleLabels}>
                            <Text style={styles.scaleText}>6.0</Text>
                            <Text style={styles.scaleText}>9.0</Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.controlItem}>
                        <View style={styles.controlHeader}>
                            <Text style={styles.controlLabel}>총 암모니아 (TAN)</Text>
                            <Text style={styles.controlValue}>{ammonia.toFixed(1)} ppm</Text>
                        </View>
                        <Slider
                            style={{ width: '100%', height: 40 }}
                            minimumValue={0}
                            maximumValue={5.0}
                            step={0.1}
                            value={ammonia}
                            onValueChange={setAmmonia}
                            minimumTrackTintColor={colors.gray[500]}
                            maximumTrackTintColor={colors.surface.lighter}
                            thumbTintColor={colors.gray[400]}
                        />
                        <View style={styles.scaleLabels}>
                            <Text style={styles.scaleText}>0 ppm</Text>
                            <Text style={styles.scaleText}>5.0 ppm</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.infoBox}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.text.muted} />
                    <Text style={styles.infoText}>
                        pH가 상승하면 비이온화 암모니아(독성) 비율이 기하급수적으로 증가합니다.
                        pH 7.0에서 8.0으로 상승 시 독성은 약 10배 강해집니다.
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: colors.gray[700],
        overflow: 'hidden',
        marginBottom: spacing.lg,
    },
    header: {
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.surface.lighter,
        backgroundColor: `${colors.primary}10`,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    title: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    subtitle: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
        marginLeft: 28,
    },
    content: {
        padding: spacing.lg,
    },
    gaugeContainer: {
        marginBottom: spacing.xl,
    },
    gaugeHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    gaugeLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
        gap: 4,
    },
    statusText: {
        fontSize: fontSize.xs,
        fontWeight: 'bold',
    },
    gaugeBarBg: {
        height: 12,
        backgroundColor: colors.surface.lighter,
        borderRadius: 6,
        overflow: 'hidden',
    },
    gaugeBarFill: {
        height: '100%',
        borderRadius: 6,
    },
    gaugeValueContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.xs,
    },
    gaugeValue: {
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    gaugeRef: {
        color: colors.gray[500],
        fontSize: fontSize.xs,
    },
    controls: {
        gap: spacing.lg,
    },
    controlItem: {
        gap: 0,
    },
    controlHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: -5, // Slider padding 보정
    },
    controlLabel: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    controlValue: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    scaleLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 10,
        marginTop: -5,
    },
    scaleText: {
        color: colors.gray[600],
        fontSize: 10,
    },
    divider: {
        height: 1,
        backgroundColor: colors.surface.lighter,
        marginVertical: spacing.xs,
    },
    infoBox: {
        flexDirection: 'row',
        backgroundColor: colors.surface.lighter,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        marginTop: spacing.lg,
        gap: spacing.sm,
    },
    infoText: {
        flex: 1,
        color: colors.text.muted,
        fontSize: fontSize.xs,
        lineHeight: 18,
    },
});
