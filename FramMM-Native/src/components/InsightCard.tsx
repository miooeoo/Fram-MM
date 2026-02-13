import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { useBusiness } from '../context/BusinessContext';

interface InsightCardProps {
    tankId?: string;
    onPress?: () => void;
}

export default function InsightCard({ tankId = 'tank_01', onPress }: InsightCardProps) {
    const { businessData } = useBusiness();
    const [daysLeft, setDaysLeft] = useState<number>(0);
    const [bepDate, setBepDate] = useState<string>('');

    useEffect(() => {
        // BusinessContext에서 가져온 목표일(BEP Date)과 현재 날짜 차이 계산
        const targetDate = new Date(businessData.bepDate);

        if (isNaN(targetDate.getTime())) {
            setBepDate('날짜 미정');
            setDaysLeft(0);
            return;
        }

        const today = new Date();
        const diffTime = targetDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        setDaysLeft(diffDays > 0 ? diffDays : 0);

        // 날짜 포맷팅
        const year = targetDate.getFullYear();
        const month = targetDate.getMonth() + 1;
        const day = targetDate.getDate();
        setBepDate(`${year}년 ${month}월 ${day}일`);
    }, [businessData.bepDate]);

    return (
        <TouchableOpacity style={styles.container} activeOpacity={0.9} onPress={onPress}>
            <View style={styles.gradient}>
                <View style={styles.header}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="trending-up" size={20} color="#34d399" />
                    </View>
                    <Text style={styles.title}>경영 인사이트 (AI 예측)</Text>
                    {/* New Badge */}
                    <View style={styles.newBadge}>
                        <Text style={styles.newText}>NEW</Text>
                    </View>
                </View>

                <View style={styles.content}>
                    <View style={styles.row}>
                        <View style={styles.item}>
                            <Text style={styles.label}>손익분기점(BEP) 달성</Text>
                            <View style={styles.valueRow}>
                                <Text style={styles.value}>{bepDate} 경</Text>
                                <Text style={styles.subValue}>(D-{daysLeft})</Text>
                            </View>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.item}>
                            <Text style={styles.label}>현재 성장 추세</Text>
                            <View style={styles.valueRow}>
                                <Text style={[styles.value, { color: '#34d399' }]}>상위 10%</Text>
                                <Ionicons name="caret-up" size={16} color="#34d399" />
                            </View>
                        </View>
                    </View>

                    <View style={styles.progressBarContainer}>
                        <View style={styles.progressLabelRow}>
                            <Text style={styles.progressLabel}>목표 매출 달성률</Text>
                            <Text style={styles.progressValue}>68%</Text>
                        </View>
                        <View style={styles.progressBarBackground}>
                            <View
                                style={[styles.progressBarFill, { width: '68%', backgroundColor: '#34d399' }]}
                            />
                        </View>
                        <View style={styles.predictionBox}>
                            <Text style={styles.predictionText}>
                                💡 "{businessData.insightMessage}"
                            </Text>
                        </View>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: spacing.lg,
        marginBottom: spacing.lg,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        backgroundColor: colors.surface.card,
        borderWidth: 1,
        borderColor: colors.gray[800],
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 4,
    },
    gradient: {
        padding: spacing.lg,
        backgroundColor: colors.surface.card, // Fallback for gradient removal
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(52, 211, 153, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.sm,
    },
    title: {
        color: '#f8fafc',
        fontSize: fontSize.md,
        fontWeight: 'bold',
        flex: 1,
    },
    newBadge: {
        backgroundColor: '#3b82f6',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    newText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    content: {
        gap: spacing.lg,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    item: {
        flex: 1,
    },
    divider: {
        width: 1,
        height: 32,
        backgroundColor: '#334155',
        marginHorizontal: spacing.lg,
    },
    label: {
        color: '#94a3b8',
        fontSize: fontSize.xs,
        marginBottom: 4,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    value: {
        color: '#f8fafc',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    subValue: {
        color: '#64748b',
        fontSize: fontSize.sm,
    },
    progressBarContainer: {
        marginTop: spacing.xs,
    },
    progressLabelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    progressLabel: {
        color: '#94a3b8',
        fontSize: fontSize.xs,
    },
    progressValue: {
        color: '#34d399',
        fontSize: fontSize.xs,
        fontWeight: 'bold',
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: '#334155',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: spacing.md,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    predictionBox: {
        marginTop: spacing.sm,
        padding: spacing.sm,
        backgroundColor: 'rgba(51, 65, 85, 0.3)',
        borderRadius: borderRadius.sm,
        borderLeftWidth: 2,
        borderLeftColor: '#34d399',
    },
    predictionText: {
        color: '#cbd5e1',
        fontSize: fontSize.xs,
        fontStyle: 'italic',
        lineHeight: 20,
    },
});
