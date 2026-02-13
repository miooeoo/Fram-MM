import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Switch,
    Alert,
    ScrollView
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

interface Props {
    isVisible: boolean;
    onClose: () => void;
    tankId: string;
    tankName: string;
}

export default function TankControlModal({ isVisible, onClose, tankId, tankName }: Props) {
    // 데모용 로컬 상태 (실제 앱에서는 서버/Context와 연동 필요)
    const [devices, setDevices] = useState({
        oxygen: true,
        heater: false,
        paddleWheel: true,
        feeder: false,
        light: true,
    });

    const toggleDevice = (device: keyof typeof devices, label: string) => {
        setDevices(prev => {
            const newState = !prev[device];
            // 간단한 토스트 메시지 대신 Alert 사용 (데모용)
            /* 
               실제 토스트 라이브러리가 없으므로, 
               사용자 경험을 해치지 않게 조용히 상태만 바꾸거나 
               중요한 변경에만 Alert를 띄울 수 있음.
               여기서는 상태 변경만 시각적으로 보여줌.
            */
            return { ...prev, [device]: newState };
        });
    };

    return (
        <Modal
            visible={isVisible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.subtitle}>기기 제어 및 설정</Text>
                            <Text style={styles.title}>{tankName}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text.muted} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.contentContainer}>
                        {/* Device List */}
                        <DeviceItem
                            icon="aperture"
                            label="산소 발생기"
                            isActive={devices.oxygen}
                            onToggle={() => toggleDevice('oxygen', '산소 발생기')}
                            color={colors.primary}
                        />
                        <DeviceItem
                            icon="thermometer"
                            label="수온 히터"
                            isActive={devices.heater}
                            onToggle={() => toggleDevice('heater', '수온 히터')}
                            color={colors.warning}
                        />
                        <DeviceItem
                            icon="water"
                            label="수차 (물순환)"
                            isActive={devices.paddleWheel}
                            onToggle={() => toggleDevice('paddleWheel', '수차')}
                            color={colors.accent}
                        />
                        <DeviceItem
                            icon="nutrition"
                            label="자동 급이기"
                            isActive={devices.feeder}
                            onToggle={() => toggleDevice('feeder', '자동 급이기')}
                            color="#8B5CF6" // Purple
                        />
                        <DeviceItem
                            icon="sunny"
                            label="조명 제어"
                            isActive={devices.light}
                            onToggle={() => toggleDevice('light', '조명')}
                            color="#F59E0B" // Amber
                        />

                        {/* Additional Settings Info */}
                        <View style={styles.infoBox}>
                            <Ionicons name="information-circle-outline" size={20} color={colors.text.muted} />
                            <Text style={styles.infoText}>
                                이 설정은 해당 수조에만 개별적으로 적용됩니다. 전체 제어는 대시보드 하단을 이용하세요.
                            </Text>
                        </View>
                    </ScrollView>

                    {/* Footer Action */}
                    <TouchableOpacity style={styles.completeButton} onPress={onClose}>
                        <Text style={styles.completeButtonText}>설정 완료</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

// 헬퍼 컴포넌트
const DeviceItem = ({ icon, label, isActive, onToggle, color }: any) => (
    <View style={styles.deviceItem}>
        <View style={[styles.iconBox, { backgroundColor: isActive ? `${color}20` : colors.gray[800] }]}>
            <Ionicons name={icon} size={24} color={isActive ? color : colors.text.muted} />
        </View>
        <View style={styles.deviceInfo}>
            <Text style={[styles.deviceLabel, isActive && { color }]}>{label}</Text>
            <Text style={styles.deviceStatus}>
                {isActive ? '가동 중' : '중지됨'}
            </Text>
        </View>
        <Switch
            value={isActive}
            onValueChange={onToggle}
            trackColor={{ false: colors.gray[700], true: `${color}80` }}
            thumbColor={isActive ? color : colors.gray[400]}
        />
    </View>
);

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        height: '60%',
        padding: spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing.lg,
        paddingBottom: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[800],
    },
    subtitle: {
        fontSize: fontSize.sm,
        color: colors.text.muted,
        marginBottom: 4,
    },
    title: {
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        color: colors.text.main,
    },
    closeButton: {
        padding: 4,
    },
    contentContainer: {
        flex: 1,
    },
    deviceItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
        backgroundColor: colors.surface.dark,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    deviceInfo: {
        flex: 1,
    },
    deviceLabel: {
        fontSize: fontSize.md,
        fontWeight: 'bold',
        color: colors.text.main,
        marginBottom: 2,
    },
    deviceStatus: {
        fontSize: fontSize.xs,
        color: colors.text.muted,
    },
    infoBox: {
        flexDirection: 'row',
        backgroundColor: colors.surface.lighter,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        alignItems: 'center',
        marginTop: spacing.md,
        marginBottom: spacing.xl,
    },
    infoText: {
        marginLeft: spacing.sm,
        color: colors.text.muted,
        fontSize: fontSize.sm,
        flex: 1,
    },
    completeButton: {
        backgroundColor: colors.primary,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
    },
    completeButtonText: {
        color: '#fff',
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
});
