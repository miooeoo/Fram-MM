import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { colors, spacing, borderRadius } from '../theme';
import BFTWaterQualityCard from '../components/bft/BFTWaterQualityCard';

const screenWidth = Dimensions.get('window').width;

// --- Mock Data Definitions ---
const CHART_LABELS = ['18:00', '20:00', '22:00', '00:00', '02:00', '04:00'];

const TANK_DATA: Record<string, any> = {
    '1': {
        labels: CHART_LABELS,
        temperature: [24.5, 24.6, 24.5, 24.4, 24.5, 24.5],
        do: [6.8, 6.7, 6.6, 6.5, 6.4, 6.3],
        sensor: {
            temperature: 24.5, oxygen: 6.3, ph: 7.5,
            ammonia_mg_L: 0.1, nitrite_mg_L: 0.05, turbidity_ntu: 10
        },
        bft: {
            ammonia: { tanThreshold: 1.0, nh3Fraction: 0.05, warningLevel: 0.8, message: '매우 양호' },
            nitrite: { protectionLevel: 1.0, clToNo2Ratio: 10, action: { type: 'NONE', urgency: 'NORMAL' }, message: '안전' },
            nitrogenCycle: { status: 'MATURE', message: '바이오플록 안정화됨', nitrificationRate: 'Optimal' },
            flocDensity: { estimated: 12, status: 'OPTIMAL' }
        }
    },
    '2': {
        labels: CHART_LABELS,
        temperature: [23.0, 23.2, 23.5, 23.8, 24.0, 24.2],
        do: [5.5, 5.2, 4.8, 4.5, 4.2, 4.0],
        sensor: {
            temperature: 24.2, oxygen: 4.0, ph: 7.1,
            ammonia_mg_L: 0.8, nitrite_mg_L: 0.6, turbidity_ntu: 25
        },
        bft: {
            ammonia: { tanThreshold: 1.0, nh3Fraction: 0.08, warningLevel: 0.8, message: '관찰 필요' },
            nitrite: { protectionLevel: 0.6, clToNo2Ratio: 3, action: { type: 'SALT', urgency: 'WARNING' }, message: '아질산 농도 주의' },
            nitrogenCycle: { status: 'NITRITE_BUILDUP', message: '아질산 축적 단계', nitrificationRate: 'Moderate' },
            flocDensity: { estimated: 25, status: 'HIGH' }
        }
    },
    '3': {
        labels: CHART_LABELS,
        temperature: [23.5, 23.3, 22.9, 21.8, 19.5, 16.5],
        do: [4.5, 4.3, 3.9, 3.0, 1.8, 0.5],
        sensor: {
            temperature: 16.5, oxygen: 0.5, ph: 6.8,
            ammonia_mg_L: 2.5, nitrite_mg_L: 1.2, turbidity_ntu: 5
        },
        bft: {
            ammonia: { tanThreshold: 1.0, nh3Fraction: 0.2, warningLevel: 0.8, message: '암모니아 스파이크' },
            nitrite: { protectionLevel: 0.2, clToNo2Ratio: 1, action: { type: 'WATER_CHANGE', urgency: 'CRITICAL' }, message: '긴급 조치 필요' },
            nitrogenCycle: { status: 'UNSTABLE', message: '시스템 붕괴 위험', nitrificationRate: 'Low' },
            flocDensity: { estimated: 5, status: 'LOW' }
        }
    }
};

const DEFAULT_DATA = TANK_DATA['1'];

export default function TankDetailScreen() {
    const navigation = useNavigation();
    const route = useRoute();

    // params fallback check to prevent crash if undefined
    const params = route.params as { tankId?: string; tankName?: string } | undefined;
    const tankId = params?.tankId || '1';
    const tankName = params?.tankName || `수조 ${tankId}`;

    const data = TANK_DATA[tankId] || DEFAULT_DATA;

    // UI State
    const [chartType, setChartType] = useState<'temp' | 'do'>('do');
    const [controls, setControls] = useState({
        oxygen: true,
        aerator: tankId !== '3',
        heater: tankId === '2',
        light: false
    });

    const toggleControl = (key: keyof typeof controls) => {
        setControls(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // Chart Settings - Fixed Scales to ensure consistency across tanks
    const fixedMinMax = chartType === 'temp'
        ? { min: 15, max: 30 }
        : { min: 0, max: 10 };

    const chartData = {
        labels: data.labels,
        datasets: [
            {
                data: chartType === 'temp' ? data.temperature : data.do,
                color: (opacity = 1) => chartType === 'temp'
                    ? `rgba(245, 158, 11, ${opacity})`
                    : `rgba(59, 130, 246, ${opacity})`,
            },
            {
                // Dummy data for fixed scaling
                data: [fixedMinMax.min, fixedMinMax.max],
                color: () => `rgba(0, 0, 0, 0)`, // Transparent
                strokeWidth: 0,
                withDots: false,
            }
        ]
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.text.main} />
                </TouchableOpacity>
                <View>
                    <Text style={styles.title}>{tankName}</Text>
                    <Text style={[styles.subtitle, { color: getStatusColor(tankId) }]}>
                        {getStatusText(tankId)}
                    </Text>
                </View>
                <View style={{ flex: 1 }} />
                <TouchableOpacity style={styles.iconButton}>
                    <Ionicons name="settings-outline" size={24} color={colors.text.main} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <BFTWaterQualityCard sensorData={data.sensor} bftAnalysis={data.bft} />

                <View style={styles.chartCard}>
                    <View style={styles.chartHeader}>
                        <Text style={styles.sectionTitle}>
                            {chartType === 'temp' ? '수온 변화 (°C)' : '용존산소(DO) 변화 (mg/L)'}
                        </Text>
                        <View style={styles.chartToggle}>
                            <TouchableOpacity
                                style={[styles.toggleBtn, chartType === 'temp' && styles.toggleBtnActive]}
                                onPress={() => setChartType('temp')}
                            >
                                <Text style={[styles.toggleText, chartType === 'temp' && styles.toggleTextActive]}>수온</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, chartType === 'do' && styles.toggleBtnActive]}
                                onPress={() => setChartType('do')}
                            >
                                <Text style={[styles.toggleText, chartType === 'do' && styles.toggleTextActive]}>DO</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <LineChart
                        data={chartData}
                        width={screenWidth - 32}
                        height={260}
                        yAxisSuffix=""
                        yAxisInterval={1}
                        fromZero={chartType === 'do'}
                        segments={5}
                        chartConfig={{
                            backgroundColor: colors.surface.card,
                            backgroundGradientFrom: colors.surface.card,
                            backgroundGradientTo: colors.surface.card,
                            decimalPlaces: 1,
                            color: (opacity = 1) => chartType === 'temp'
                                ? `rgba(245, 158, 11, ${opacity})`
                                : `rgba(59, 130, 246, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
                            style: { borderRadius: 16 },
                            propsForDots: { r: "5", strokeWidth: "2", stroke: colors.surface.lighter },
                            fillShadowGradientFrom: chartType === 'temp' ? '#F59E0B' : '#3B82F6',
                            fillShadowGradientTo: chartType === 'temp' ? '#F59E0B' : '#3B82F6',
                            fillShadowGradientOpacity: 0.2,
                        }}
                        bezier
                        style={styles.chart}
                    />
                </View>

                <View style={styles.controlGrid}>
                    <ControlCard
                        icon={controls.oxygen ? "water" : "water-off"}
                        label="액산 탱크"
                        status={controls.oxygen}
                        color={colors.primary}
                        onPress={() => toggleControl('oxygen')}
                    />
                    <ControlCard
                        icon={controls.aerator ? "fan" : "fan-off"}
                        label="에어레이터"
                        status={controls.aerator}
                        color={colors.accent || '#8B5CF6'}
                        onPress={() => toggleControl('aerator')}
                    />
                    <ControlCard
                        icon={controls.heater ? "thermometer" : "thermometer-alert"}
                        label="히터"
                        status={controls.heater}
                        color={colors.warning}
                        onPress={() => toggleControl('heater')}
                    />
                    <ControlCard
                        icon={controls.light ? "flash" : "flash-off"}
                        label="조명"
                        status={controls.light}
                        color="#FBBF24"
                        onPress={() => toggleControl('light')}
                    />
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

function getStatusText(id: string) {
    if (id === '3') return '상태 나쁨 (위험)';
    if (id === '2') return '주의 필요';
    return '정상 가동 중';
}

function getStatusColor(id: string) {
    if (id === '3') return colors.status.critical;
    if (id === '2') return colors.status.warning;
    return colors.status.normal; // safe fallback (removed non-existent colors.success)
}

function ControlCard({ icon, label, status, color, onPress }: { icon: string, label: string, status: boolean, color: string, onPress: () => void }) {
    const bgColor = status ? `${color}20` : colors.surface.lighter;
    const iconColor = status ? color : colors.text.muted;
    const badgeBg = status ? `${colors.status.normal}20` : colors.surface.lighter;
    const badgeColor = status ? colors.status.normal : colors.text.muted;

    return (
        <TouchableOpacity style={styles.controlCard} onPress={onPress} activeOpacity={0.7}>
            <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
                <MaterialCommunityIcons name={icon as any} size={24} color={iconColor} />
            </View>
            <Text style={styles.controlLabel}>{label}</Text>
            <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                <Text style={[styles.statusText, { color: badgeColor }]}>
                    {status ? 'O N' : 'OFF'}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.surface.dark },
    header: {
        flexDirection: 'row', alignItems: 'center', paddingTop: 50, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg,
        borderBottomWidth: 1, borderBottomColor: '#1f293780',
    },
    backButton: { padding: 8, marginRight: 8 },
    iconButton: { padding: 8 },
    title: { color: colors.text.main, fontSize: 18, fontWeight: 'bold' },
    subtitle: { fontSize: 12, fontWeight: '500' },
    scrollContent: { paddingTop: 16 },
    chartCard: {
        marginHorizontal: 16, marginBottom: 16, padding: 16,
        backgroundColor: colors.surface.card, borderRadius: 16, alignItems: 'center',
    },
    chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 16 },
    sectionTitle: { color: colors.text.main, fontSize: 14, fontWeight: '600' },
    chartToggle: { flexDirection: 'row', backgroundColor: colors.surface.lighter, borderRadius: 8, padding: 2 },
    toggleBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
    toggleBtnActive: { backgroundColor: colors.surface.card },
    toggleText: { color: colors.text.muted, fontSize: 12, fontWeight: '500' },
    toggleTextActive: { color: colors.text.main, fontWeight: 'bold' },
    chart: { borderRadius: 16, paddingRight: 40, marginTop: 8 },
    controlGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 12, marginBottom: 16 },
    controlCard: { width: '46%', backgroundColor: colors.surface.card, margin: '2%', borderRadius: 16, padding: 16, alignItems: 'center' },
    iconContainer: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    controlLabel: { color: colors.text.main, fontSize: 14, fontWeight: '600', marginBottom: 8 },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
    statusText: { fontSize: 12, fontWeight: 'bold' }
});
