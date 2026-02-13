import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-gifted-charts';
import { MOCK_TANKS, OXYGEN_HISTORY } from '../constants';

interface TankDetailProps {
    tankId: string;
    onBack: () => void;
}

const TankDetail: React.FC<TankDetailProps> = ({ tankId, onBack }) => {
    const tank = MOCK_TANKS.find(t => t.id === tankId) || MOCK_TANKS[0];

    // Prepare chart data format for gifted-charts
    const chartData = OXYGEN_HISTORY.map(item => ({
        value: item.value,
        label: item.time,
        labelTextStyle: { color: 'gray', fontSize: 10 },
    }));

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <MaterialIcons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{tank.name}</Text>
                <View style={styles.liveBadge}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>실시간</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Status Alert */}
                <View style={styles.alertContainer}>
                    <View style={styles.alertBox}>
                        <MaterialIcons name="check-circle" size={20} color="#00FBBC" />
                        <Text style={styles.alertText}>모든 수치가 최적 범위 내에 있습니다</Text>
                    </View>
                </View>

                {/* Main Chart Card */}
                <View style={styles.chartCardWrapper}>
                    <View style={styles.chartCard}>
                        <View style={styles.chartHeader}>
                            <View>
                                <Text style={styles.chartLabel}>용존 산소량 (DO)</Text>
                                <View style={styles.chartValueRow}>
                                    <Text style={styles.chartValue}>{tank.oxygen}</Text>
                                    <Text style={styles.chartUnit}>mg/L</Text>
                                </View>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <View style={styles.trendBadge}>
                                    <MaterialIcons name="trending-down" size={14} color="#f87171" />
                                    <Text style={styles.trendText}>-0.2%</Text>
                                </View>
                                <Text style={styles.trendSubText}>최근 3시간</Text>
                            </View>
                        </View>

                        <View style={styles.chartContainer}>
                            <LineChart
                                data={chartData}
                                areaChart
                                curved
                                color="#00FBBC"
                                startFillColor="#00FBBC"
                                startOpacity={0.3}
                                endFillColor="#00FBBC"
                                endOpacity={0.0}
                                thickness={3}
                                hideDataPoints
                                hideRules
                                hideYAxisText
                                yAxisThickness={0}
                                xAxisThickness={0}
                                initialSpacing={10}
                                spacing={50} // Adjust based on screen width usually
                                height={150}
                                width={300} // Fixed width for simplicity or use Dimensions
                            />
                            {/* Threshold Line Visual (Simple absolute view) */}
                            <View style={styles.thresholdLine}>
                                <Text style={styles.thresholdText}>임계 최소값</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Secondary Metrics */}
                <View style={styles.metricsRow}>
                    <MetricSmallCard
                        label="수온"
                        value={`${tank.temp}°C`}
                        icon="thermostat"
                        status="안정적"
                        trend="flat"
                        color="blue"
                    />
                    <MetricSmallCard
                        label="pH 농도"
                        value={tank.ph.toString()}
                        icon="water-drop"
                        status="+0.5%"
                        trend="up"
                        color="accent"
                    />
                </View>

                {/* Controls */}
                <View style={styles.controlsSection}>
                    <Text style={styles.controlsTitle}>장비 제어</Text>
                    <View style={styles.controlsList}>
                        <ControlRow label="에어레이터 펌프" subLabel="상태: 가동 중 (자동)" icon="air" active={true} color="blue" />
                        <ControlRow label="수조 히터" subLabel="상태: 꺼짐" icon="mode-heat" active={false} color="orange" />
                        <ControlRow label="자동 급이기" subLabel="다음: 18:00" icon="set-meal" active={true} color="purple" />
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

const MetricSmallCard: React.FC<any> = ({ label, value, icon, status, trend, color }) => {
    const isAccent = color === 'accent';
    // Map simple colors to hex
    const colorMap: any = {
        blue: '#60a5fa',
        accent: '#00FBBC',
        orange: '#fb923c',
        purple: '#c084fc',
    };
    const themeColor = colorMap[color] || '#00FBBC';
    const textColor = themeColor;

    return (
        <View style={styles.smallCard}>
            <View style={styles.cardHeader}>
                <View style={[styles.iconBox, { backgroundColor: themeColor + '20' }]}>
                    <MaterialIcons name={icon as any} size={20} color={themeColor} />
                </View>
                <View style={styles.statusRow}>
                    <MaterialIcons name={trend === 'up' ? 'trending-up' : 'trending-flat'} size={16} color={textColor} />
                    <Text style={[styles.statusText, { color: textColor }]}>{status}</Text>
                </View>
            </View>
            <View>
                <Text style={styles.cardLabel}>{label}</Text>
                <Text style={styles.cardValue}>{value}</Text>
            </View>
        </View>
    );
};

const ControlRow: React.FC<any> = ({ label, subLabel, icon, active, color }) => {
    const [isOn, setIsOn] = useState(active);

    const colors: Record<string, string> = {
        blue: '#3b82f6',
        orange: '#f97316',
        purple: '#a855f7'
    };
    const themeColor = colors[color] || '#3b82f6';

    return (
        <View style={[styles.controlRow, !isOn && { opacity: 0.75 }]}>
            <View style={styles.controlInfo}>
                <View style={[styles.controlIcon, { backgroundColor: themeColor + '20' }]}>
                    <MaterialIcons name={icon as any} size={24} color={themeColor} />
                </View>
                <View>
                    <Text style={styles.controlLabel}>{label}</Text>
                    <Text style={styles.controlSubLabel}>{subLabel}</Text>
                </View>
            </View>

            <Switch
                value={isOn}
                onValueChange={setIsOn}
                trackColor={{ false: '#374151', true: themeColor }}
                thumbColor={'#fff'}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(55, 65, 81, 0.5)',
        backgroundColor: 'rgba(17, 24, 39, 0.9)',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    headerTitle: {
        flex: 1, // acts as text-center if needed but flex-1 pushes liveBadge to end
        textAlign: 'center',
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(0, 251, 188, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 9999,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#00FBBC',
    },
    liveText: {
        color: '#00FBBC',
        fontSize: 12,
        fontWeight: 'bold',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    alertContainer: {
        padding: 16,
        paddingBottom: 8,
    },
    alertBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(0, 251, 188, 0.1)',
        borderColor: 'rgba(0, 251, 188, 0.2)',
        borderWidth: 1,
        padding: 12,
        borderRadius: 8,
    },
    alertText: {
        color: '#00FBBC',
        fontSize: 14,
        fontWeight: '500',
    },
    chartCardWrapper: {
        padding: 16,
        paddingVertical: 8,
    },
    chartCard: {
        backgroundColor: '#1f2937',
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: '#374151',
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    chartLabel: {
        color: '#9ca3af',
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 4,
    },
    chartValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    chartValue: {
        color: 'white',
        fontSize: 36,
        fontWeight: 'bold',
    },
    chartUnit: {
        color: '#9ca3af',
        fontSize: 16,
        fontWeight: '500',
    },
    trendBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    trendText: {
        color: '#f87171',
        fontSize: 12,
        fontWeight: 'bold',
    },
    trendSubText: {
        color: '#6b7280',
        fontSize: 12,
        marginTop: 4,
    },
    chartContainer: {
        alignItems: 'center',
        overflow: 'hidden', // Clip content if needed
    },
    thresholdLine: {
        position: 'absolute',
        top: '70%',
        width: '100%',
        borderTopWidth: 1,
        borderTopColor: 'rgba(239, 68, 68, 0.3)',
        borderStyle: 'dashed', // dashed border style works on Views in recent RN
    },
    thresholdText: {
        position: 'absolute',
        right: 0,
        top: -8, // slight offset
        color: '#f87171',
        fontSize: 10,
        backgroundColor: '#1f2937',
        paddingHorizontal: 4,
    },
    metricsRow: {
        flexDirection: 'row',
        gap: 16,
        padding: 16,
        paddingVertical: 8,
    },
    smallCard: {
        flex: 1,
        backgroundColor: '#1f2937',
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#374151',
        gap: 12,
        justifyContent: 'space-between',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    iconBox: {
        padding: 8,
        borderRadius: 8,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    statusText: {
        fontSize: 14,
        fontWeight: '500',
    },
    cardLabel: {
        color: '#9ca3af',
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 4,
    },
    cardValue: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
    },
    controlsSection: {
        padding: 16,
        paddingTop: 24,
    },
    controlsTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    controlsList: {
        gap: 12,
    },
    controlRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1f2937',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#374151',
    },
    controlInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    controlIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    controlLabel: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    controlSubLabel: {
        color: '#9ca3af',
        fontSize: 14,
    },
});

export default TankDetail;
