import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { TankData } from '../types';
import { MOCK_TANKS } from '../constants';

interface DashboardProps {
    onTankSelect: (id: string) => void;
    triggerEmergency: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onTankSelect, triggerEmergency }) => {
    return (
        <ScrollView contentContainerStyle={styles.container}>
            {/* Header Profile Section */}
            <View style={styles.header}>
                <View style={styles.profileImageContainer}>
                    <Image
                        source={{ uri: 'https://picsum.photos/id/64/200/200' }}
                        style={styles.profileImage}
                    />
                    <View style={styles.statusDot}></View>
                </View>
                <View style={styles.headerTextContainer}>
                    <Text style={styles.welcomeText}>안녕하세요, 김양식님</Text>
                    <View style={styles.infoRow}>
                        <MaterialIcons name="location-on" size={14} color="#9ca3af" />
                        <Text style={styles.infoText}>제1양식장 - A구역</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <MaterialIcons name="cloud" size={14} color="#9ca3af" />
                        <Text style={styles.infoText}>26°C 약간 흐림</Text>
                    </View>
                </View>
            </View>

            {/* System Status Banner */}
            <View style={styles.bannerContainer}>
                <LinearGradient
                    colors={['rgba(0, 51, 102, 0.9)', 'rgba(0, 51, 102, 0.6)']} // approximated colors
                    style={styles.banner}
                >
                    {/* Decorative blur circle is hard to replicate exactly without absolute views and blur, skipping for simplicity or using a simpler approach */}
                    <View style={styles.bannerContent}>
                        <View style={styles.checkIconContainer}>
                            <MaterialIcons name="check-circle" size={30} color="#00FBBC" />
                        </View>
                        <View style={styles.bannerTextContainer}>
                            <Text style={styles.bannerTitle}>모든 시스템 정상</Text>
                            <Text style={styles.bannerSubtitle}>현재 모든 수조의 수질이 최적입니다.</Text>
                        </View>
                        <TouchableOpacity onPress={triggerEmergency} style={styles.warningButton}>
                            <MaterialIcons name="warning" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </LinearGradient>
            </View>

            {/* Quick Actions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickActionsContainer}>
                {[
                    { label: '전체 급이', icon: 'water-drop', color: '#00FBBC' },
                    { label: '에어레이터', icon: 'air', color: '#60a5fa' }, // 'wind_power' -> 'air' mapping for MaterialIcons
                    { label: '조명 제어', icon: 'lightbulb', color: '#facc15' },
                    { label: '비상 정지', icon: 'stop-circle', color: '#f87171' },
                ].map((action, idx) => (
                    <TouchableOpacity key={idx} style={styles.actionButton}>
                        <MaterialIcons name={action.icon as any} size={20} color={action.color} />
                        <Text style={styles.actionButtonText}>{action.label}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Tank Cards */}
            <View style={styles.tankList}>
                {MOCK_TANKS.map((tank) => (
                    <TankCard key={tank.id} tank={tank} onClick={() => onTankSelect(tank.id)} />
                ))}
            </View>

            {/* Recent Alerts (Bottom) */}
            <View style={styles.alertsContainer}>
                <View style={styles.alertsHeader}>
                    <Text style={styles.sectionTitle}>최근 알림</Text>
                    <TouchableOpacity>
                        <Text style={styles.viewAllText}>모두 보기</Text>
                    </TouchableOpacity>
                </View>
                <View style={styles.alertItem}>
                    <View style={styles.alertIconContainer}>
                        <MaterialIcons name="thermostat" size={20} color="#facc15" />
                    </View>
                    <View style={styles.alertTextContainer}>
                        <Text style={styles.alertTitle}>수온 경고</Text>
                        <Text style={styles.alertSubtitle}>수조 02가 목표 온도보다 2.4°C 낮습니다.</Text>
                    </View>
                    <Text style={styles.alertTime}>10분 전</Text>
                </View>
            </View>
        </ScrollView>
    );
};

interface TankCardProps {
    tank: TankData;
    onClick: () => void;
}

const TankCard: React.FC<TankCardProps> = ({ tank, onClick }) => {
    // Determine status colors
    let statusColor = '#00FBBC'; // Accent
    if (tank.status === 'warning') statusColor = '#facc15';
    if (tank.status === 'critical') statusColor = '#ef4444';

    return (
        <TouchableOpacity onPress={onClick} activeOpacity={0.9} style={styles.tankCard}>
            {/* Tank Image Header */}
            <View style={styles.tankImageContainer}>
                <ImageBackground source={{ uri: tank.imageUrl }} style={styles.tankImage} resizeMode="cover">
                    <LinearGradient
                        colors={['transparent', 'rgba(23, 34, 54, 0.8)', '#1F2937']}
                        style={styles.imageGradient}
                    />

                    {/* Status Badge */}
                    {tank.status === 'warning' && (
                        <View style={styles.warningBadge}>
                            <View style={styles.pingDot} />
                            <View style={styles.staticDot} />
                        </View>
                    )}

                    <View style={styles.tankHeaderContent}>
                        <View>
                            <Text style={styles.tankName}>{tank.name} - {tank.type}</Text>
                            <Text style={styles.tankUpdate}>최종 업데이트: {tank.lastUpdated}</Text>
                        </View>
                        <View style={styles.liveBadge}>
                            <View style={styles.liveDot} />
                            <Text style={styles.liveText}>실시간</Text>
                        </View>
                    </View>
                </ImageBackground>
            </View>

            {/* Tank Metrics */}
            <View style={styles.metricsGrid}>
                <MetricBox label="수온" value={`${tank.temp}°C`} icon="thermostat" status={tank.status === 'warning' ? 'low' : 'normal'} />
                <MetricBox label="pH" value={tank.ph.toString()} icon="science" status="normal" />
                <MetricBox label="용존산소" value={tank.oxygen.toString()} icon="water-drop" status={tank.oxygen < 4 ? 'critical' : 'normal'} />
            </View>

            {/* Quick Controls */}
            <View style={styles.controlsContainer}>
                <TouchableOpacity style={styles.settingsButton}>
                    <MaterialIcons name="settings-input-component" size={20} color="#93c5fd" />
                    <Text style={styles.settingsButtonText}>설정 조정</Text>
                </TouchableOpacity>
                <View style={styles.verticalDivider} />
                <View style={styles.toggleContainer}>
                    {/* Making a simple switch visual */}
                    <View style={[styles.switchTrack, { backgroundColor: '#00FBBC' }]}>
                        <View style={[styles.switchThumb, { transform: [{ translateX: 14 }] }]} />
                    </View>
                    <Text style={styles.switchLabel}>펌프</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const MetricBox: React.FC<{ label: string; value: string; icon: string; status: 'normal' | 'low' | 'critical' }> = ({ label, value, icon, status }) => {
    let statusColor = "#00FBBC";
    let statusIcon = "trending-flat";
    let statusText = "안정";
    let borderColor = "#374151"; // gray-700

    if (status === 'low') {
        statusColor = "#facc15";
        statusIcon = "arrow-drop-down";
        statusText = "낮음";
    } else if (status === 'critical') {
        statusColor = "#ef4444";
        statusIcon = "warning";
        statusText = "위험";
        borderColor = "#ef4444";
    }

    return (
        <View style={[styles.metricBox, { borderColor: borderColor }]}>
            <View style={styles.metricHeader}>
                <MaterialIcons name={icon as any} size={16} color="#9ca3af" />
                <Text style={styles.metricLabel}>{label}</Text>
            </View>
            <Text style={styles.metricValue}>{value}</Text>
            <View style={styles.metricStatus}>
                <MaterialIcons name={statusIcon as any} size={14} color={statusColor} />
                <Text style={[styles.metricStatusText, { color: statusColor }]}>{statusText}</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingBottom: 40,
        backgroundColor: '#111827', // surface-dark (approximated)
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        gap: 16,
    },
    profileImageContainer: {
        position: 'relative',
        width: 64,
        height: 64,
    },
    profileImage: {
        width: 64,
        height: 64,
        borderRadius: 32,
        borderWidth: 2,
        borderColor: '#00FBBC',
    },
    statusDot: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 16,
        height: 16,
        backgroundColor: '#00FBBC',
        borderRadius: 8,
        borderWidth: 2,
        borderColor: '#111827',
    },
    headerTextContainer: {
        flex: 1,
    },
    welcomeText: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 4,
    },
    infoText: {
        color: '#9ca3af',
        fontSize: 14,
        fontWeight: '500',
    },
    bannerContainer: {
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    banner: {
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(0, 51, 102, 0.4)',
    },
    bannerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    checkIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(0, 251, 188, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bannerTextContainer: {
        flex: 1,
    },
    bannerTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    bannerSubtitle: {
        color: '#dbeafe', // blue-100
        fontSize: 14,
    },
    warningButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        padding: 8,
        borderRadius: 8,
    },
    quickActionsContainer: {
        paddingHorizontal: 16,
        paddingBottom: 20,
        gap: 12,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: '#1f2937', // surface-card
        borderRadius: 9999,
        borderWidth: 1,
        borderColor: '#374151',
    },
    actionButtonText: {
        color: '#e5e7eb',
        fontSize: 14,
        fontWeight: '500',
    },
    tankList: {
        paddingHorizontal: 16,
        gap: 16,
    },
    tankCard: {
        backgroundColor: '#1f2937',
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#374151',
        marginBottom: 16,
    },
    tankImageContainer: {
        height: 128,
    },
    tankImage: {
        width: '100%',
        height: '100%',
    },
    imageGradient: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '100%',
    },
    warningBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 12,
        height: 12,
    },
    pingDot: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 6,
        backgroundColor: '#facc15',
        opacity: 0.75,
    },
    staticDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#facc15',
    },
    tankHeaderContent: {
        position: 'absolute',
        bottom: 12,
        left: 16,
        right: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    tankName: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
    tankUpdate: {
        color: '#9ca3af',
        fontSize: 12,
        marginTop: 2,
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(0, 251, 188, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(0, 251, 188, 0.2)',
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
    metricsGrid: {
        padding: 16,
        flexDirection: 'row',
        gap: 12,
    },
    metricBox: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#111827',
        borderWidth: 1,
    },
    metricHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    metricLabel: {
        color: '#9ca3af',
        fontSize: 12,
        fontWeight: '500',
    },
    metricValue: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    metricStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    metricStatusText: {
        fontSize: 12,
    },
    controlsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 16,
        gap: 12,
    },
    settingsButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 10,
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(59, 130, 246, 0.2)',
    },
    settingsButtonText: {
        color: '#93c5fd',
        fontSize: 14,
        fontWeight: '600',
    },
    verticalDivider: {
        width: 1,
        height: 24,
        backgroundColor: '#374151',
    },
    toggleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 8,
    },
    switchTrack: {
        width: 36,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        paddingHorizontal: 2,
    },
    switchThumb: {
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: 'white',
    },
    switchLabel: {
        color: '#d1d5db',
        fontSize: 12,
        fontWeight: '500',
    },
    alertsContainer: {
        paddingHorizontal: 16,
        marginTop: 8,
    },
    alertsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    viewAllText: {
        color: '#00FBBC', // Primary/Accent color
        fontSize: 14,
        fontWeight: '500',
    },
    alertItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        backgroundColor: '#1f2937',
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#facc15',
    },
    alertIconContainer: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(250, 204, 21, 0.1)',
    },
    alertTextContainer: {
        flex: 1,
    },
    alertTitle: {
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
    },
    alertSubtitle: {
        color: '#9ca3af',
        fontSize: 12,
    },
    alertTime: {
        color: '#6b7280',
        fontSize: 12,
    },
});

export default Dashboard;
