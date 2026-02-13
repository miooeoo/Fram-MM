/**
 * BFT 수질 분석 컴포넌트
 * 
 * BFT 바이오플록 양식 전용 수질 상태 표시:
 * - pH-암모니아 동적 독성
 * - 아질산-염도 보호 수준
 * - 질소 사이클 상태
 * - DO 예측 경고
 */

import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors as theme } from '../../theme'; // 테마 호환성을 위해 colors를 theme으로 별칭 import

interface BFTAnalysis {
    ammonia?: {
        tanThreshold: number;
        nh3Fraction: number;
        warningLevel: number;
        message: string;
    };
    nitrite?: {
        protectionLevel: number;
        clToNo2Ratio: number;
        action: { type: string; urgency: string };
        message: string;
        targetSalinity?: number;
    };
    nitrogenCycle?: {
        status: string;
        message: string;
        nitrificationRate: string;
    };
    flocDensity?: {
        estimated: number;
        status: string;
    };
}

interface SensorData {
    temperature: number;
    oxygen: number;
    ph: number;
    ammonia_mg_L?: number;
    nitrite_mg_L?: number;
    nitrate_mg_L?: number;
    salinity_ppt?: number;
    turbidity_ntu?: number;
}

interface Props {
    sensorData: SensorData;
    bftAnalysis?: BFTAnalysis;
}

export default function BFTWaterQualityCard({ sensorData, bftAnalysis }: Props) {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        // 경고 시 펄스 애니메이션
        if (bftAnalysis?.nitrite?.action.urgency === 'CRITICAL') {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.05,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        }
    }, [bftAnalysis?.nitrite?.action.urgency]);

    const getNitrogenCycleColor = (status?: string) => {
        switch (status) {
            case 'MATURE': return theme.status.normal;
            case 'STARTUP': return theme.primary; // theme.accent.blue가 없으므로 primary로 대체
            case 'AMMONIA_BUILDUP':
            case 'NITRITE_BUILDUP': return theme.status.warning;
            case 'UNSTABLE': return theme.status.critical;
            default: return theme.text.muted;
        }
    };

    const getProtectionLevelColor = (level: number) => {
        if (level >= 0.8) return theme.status.normal;
        if (level >= 0.5) return theme.status.warning;
        return theme.status.critical;
    };

    return (
        <View style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <MaterialCommunityIcons name="bacteria" size={24} color={theme.primary} />
                <Text style={styles.title}>BFT 수질 분석</Text>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>바이오플록</Text>
                </View>
            </View>

            {/* 센서 데이터 그리드 */}
            <View style={styles.sensorGrid}>
                <SensorItem
                    icon="thermometer"
                    label="수온"
                    value={`${sensorData.temperature?.toFixed(1) || '--'}°C`}
                    status={getTemperatureStatus(sensorData.temperature)}
                />
                <SensorItem
                    icon="molecule"
                    label="DO"
                    value={`${sensorData.oxygen?.toFixed(1) || '--'} mg/L`}
                    status={getDOStatus(sensorData.oxygen)}
                />
                <SensorItem
                    icon="flask"
                    label="pH"
                    value={sensorData.ph?.toFixed(2) || '--'}
                    status={getPHStatus(sensorData.ph)}
                />
                {sensorData.ammonia_mg_L !== undefined && (
                    <SensorItem
                        icon="chemical-weapon"
                        label="암모니아"
                        value={`${sensorData.ammonia_mg_L.toFixed(2)} mg/L`}
                        status={getAmmoniaStatus(sensorData.ammonia_mg_L, bftAnalysis?.ammonia)}
                    />
                )}
                {sensorData.nitrite_mg_L !== undefined && (
                    <SensorItem
                        icon="test-tube"
                        label="아질산"
                        value={`${sensorData.nitrite_mg_L.toFixed(2)} mg/L`}
                        status={getNitriteStatus(sensorData.nitrite_mg_L)}
                    />
                )}
                {sensorData.turbidity_ntu !== undefined && (
                    <SensorItem
                        icon="water-opacity"
                        label="플록 밀도"
                        value={`${sensorData.turbidity_ntu.toFixed(0)} NTU`}
                        status={bftAnalysis?.flocDensity?.status || 'normal'}
                    />
                )}
            </View>

            {/* 질소 사이클 상태 */}
            {bftAnalysis?.nitrogenCycle && (
                <View style={styles.cycleContainer}>
                    <View style={styles.cycleHeader}>
                        <MaterialCommunityIcons
                            name="recycle"
                            size={20}
                            color={getNitrogenCycleColor(bftAnalysis.nitrogenCycle.status)}
                        />
                        <Text style={styles.cycleTitle}>질소 사이클</Text>
                    </View>
                    <Text style={[
                        styles.cycleMessage,
                        { color: getNitrogenCycleColor(bftAnalysis.nitrogenCycle.status) }
                    ]}>
                        {bftAnalysis.nitrogenCycle.message}
                    </Text>
                </View>
            )}

            {/* 아질산-염도 보호 경고 */}
            {bftAnalysis?.nitrite?.action.type !== 'NONE' && (
                <Animated.View style={[
                    styles.warningContainer,
                    bftAnalysis?.nitrite?.action.urgency === 'CRITICAL' && styles.criticalWarning,
                    { transform: [{ scale: pulseAnim }] }
                ]}>
                    <MaterialCommunityIcons
                        name={bftAnalysis?.nitrite?.action.urgency === 'CRITICAL' ? 'alert-octagon' : 'alert'}
                        size={24}
                        color={bftAnalysis?.nitrite?.action.urgency === 'CRITICAL' ? '#fff' : theme.status.warning}
                    />
                    <View style={styles.warningTextContainer}>
                        <Text style={[
                            styles.warningTitle,
                            bftAnalysis?.nitrite?.action.urgency === 'CRITICAL' && styles.criticalText
                        ]}>
                            {bftAnalysis?.nitrite?.action.urgency === 'CRITICAL' ? '긴급 조치 필요' : '주의'}
                        </Text>
                        <Text style={[
                            styles.warningMessage,
                            bftAnalysis?.nitrite?.action.urgency === 'CRITICAL' && styles.criticalText
                        ]}>
                            {bftAnalysis?.nitrite?.message}
                        </Text>
                    </View>
                </Animated.View>
            )}

            {/* 보호 수준 게이지 */}
            {sensorData.nitrite_mg_L !== undefined && bftAnalysis?.nitrite && (
                <View style={styles.protectionContainer}>
                    <Text style={styles.protectionLabel}>Cl:NO₂ 보호 수준</Text>
                    <View style={styles.protectionBar}>
                        <View
                            style={[
                                styles.protectionFill,
                                {
                                    width: `${bftAnalysis.nitrite.protectionLevel * 100}%`,
                                    backgroundColor: getProtectionLevelColor(bftAnalysis.nitrite.protectionLevel)
                                }
                            ]}
                        />
                    </View>
                    <Text style={styles.protectionValue}>
                        {(bftAnalysis.nitrite.protectionLevel * 100).toFixed(0)}%
                        (비율 {bftAnalysis.nitrite.clToNo2Ratio?.toFixed(1) || '--'}:1)
                    </Text>
                </View>
            )}
        </View>
    );
}

// 센서 아이템 컴포넌트
function SensorItem({ icon, label, value, status }: {
    icon: string;
    label: string;
    value: string;
    status: 'normal' | 'warning' | 'danger' | 'LOW' | 'HIGH' | 'OPTIMAL' | string;
}) {
    const getStatusColor = () => {
        switch (status) {
            case 'normal':
            case 'OPTIMAL': return theme.status.normal;
            case 'warning':
            case 'LOW':
            case 'HIGH': return theme.status.warning;
            case 'danger': return theme.status.critical;
            default: return theme.text.main;
        }
    };

    return (
        <View style={styles.sensorItem}>
            <MaterialCommunityIcons name={icon as any} size={20} color={getStatusColor()} />
            <Text style={styles.sensorLabel}>{label}</Text>
            <Text style={[styles.sensorValue, { color: getStatusColor() }]}>{value}</Text>
        </View>
    );
}

// 상태 판단 함수들
function getTemperatureStatus(temp?: number): 'normal' | 'warning' | 'danger' {
    if (!temp) return 'normal';
    if (temp < 15 || temp > 30) return 'danger';
    if (temp < 20 || temp > 28) return 'warning';
    return 'normal';
}

function getDOStatus(do_val?: number): 'normal' | 'warning' | 'danger' {
    if (!do_val) return 'normal';
    if (do_val < 3) return 'danger';
    if (do_val < 5) return 'warning';
    return 'normal';
}

function getPHStatus(ph?: number): 'normal' | 'warning' | 'danger' {
    if (!ph) return 'normal';
    if (ph < 6.5 || ph > 9.0) return 'danger';
    if (ph < 7.0 || ph > 8.5) return 'warning';
    return 'normal';
}

function getAmmoniaStatus(ammonia: number, analysis?: BFTAnalysis['ammonia']): 'normal' | 'warning' | 'danger' {
    if (!analysis) {
        if (ammonia > 2) return 'danger';
        if (ammonia > 1) return 'warning';
        return 'normal';
    }
    if (ammonia > analysis.tanThreshold) return 'danger';
    if (ammonia > analysis.warningLevel) return 'warning';
    return 'normal';
}

function getNitriteStatus(nitrite: number): 'normal' | 'warning' | 'danger' {
    if (nitrite > 1) return 'danger';
    if (nitrite > 0.5) return 'warning';
    return 'normal';
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: theme.surface.card,
        borderRadius: 16,
        padding: 16,
        marginHorizontal: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.text.main,
        marginLeft: 8,
        flex: 1,
    },
    badge: {
        backgroundColor: `${theme.primary}20`,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeText: {
        fontSize: 12,
        color: theme.primary,
        fontWeight: '500',
    },
    sensorGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 12,
    },
    sensorItem: {
        width: '33.33%',
        alignItems: 'center',
        paddingVertical: 8,
    },
    sensorLabel: {
        fontSize: 11,
        color: theme.text.muted,
        marginTop: 4,
    },
    sensorValue: {
        fontSize: 14,
        fontWeight: '600',
        marginTop: 2,
    },
    cycleContainer: {
        backgroundColor: theme.surface.lighter,
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
    },
    cycleHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    cycleTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: theme.text.main,
        marginLeft: 8,
    },
    cycleMessage: {
        fontSize: 13,
        marginLeft: 28,
    },
    warningContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${theme.status.warning}20`,
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
    },
    criticalWarning: {
        backgroundColor: theme.status.critical,
    },
    warningTextContainer: {
        marginLeft: 12,
        flex: 1,
    },
    warningTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.status.warning,
    },
    warningMessage: {
        fontSize: 13,
        color: theme.text.muted,
        marginTop: 2,
    },
    criticalText: {
        color: '#fff',
    },
    protectionContainer: {
        marginTop: 8,
    },
    protectionLabel: {
        fontSize: 12,
        color: theme.text.muted,
        marginBottom: 4,
    },
    protectionBar: {
        height: 8,
        backgroundColor: theme.surface.lighter,
        borderRadius: 4,
        overflow: 'hidden',
    },
    protectionFill: {
        height: '100%',
        borderRadius: 4,
    },
    protectionValue: {
        fontSize: 12,
        color: theme.text.muted,
        marginTop: 4,
        textAlign: 'right',
    },
});
