import React from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

export interface AlertItem {
    id: string;
    tankId?: string;
    tankName: string;
    type: 'critical' | 'warning';
    title: string;
    message: string;
    onResolve?: () => void;
}

interface AlertListModalProps {
    visible: boolean;
    onClose: () => void;
    alerts: AlertItem[];
}

const AlertListModal: React.FC<AlertListModalProps> = ({ visible, onClose, alerts }) => {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerTitleRow}>
                            <View style={styles.warningIcon}>
                                <Ionicons name="warning" size={24} color="#FEF2F2" />
                            </View>
                            <View>
                                <Text style={styles.headerTitle}>현재 발생한 경고</Text>
                                <Text style={styles.headerSubtitle}>총 {alerts.length}건의 조치가 필요합니다</Text>
                            </View>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text.main} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                        {alerts.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="checkmark-circle" size={48} color={colors.accent} />
                                <Text style={styles.emptyStateText}>모든 수조가 안전합니다</Text>
                            </View>
                        ) : (
                            alerts.map((alert) => (
                                <View key={alert.id} style={styles.alertItem}>
                                    <View style={[
                                        styles.alertIcon,
                                        alert.type === 'critical' ? styles.iconCritical : styles.iconWarning
                                    ]}>
                                        <Ionicons
                                            name={alert.type === 'critical' ? "alert-circle" : "warning"}
                                            size={24}
                                            color={alert.type === 'critical' ? colors.danger : colors.warning}
                                        />
                                    </View>
                                    <View style={styles.alertContent}>
                                        <View style={styles.alertTopRow}>
                                            <Text style={[
                                                styles.tankName,
                                                alert.type === 'critical' ? { color: colors.danger } : { color: colors.warning }
                                            ]}>
                                                {alert.tankName}
                                            </Text>
                                            <View style={[
                                                styles.badge,
                                                alert.type === 'critical' ? styles.badgeCritical : styles.badgeWarning
                                            ]}>
                                                <Text style={[
                                                    styles.badgeText,
                                                    alert.type === 'critical' ? styles.badgeTextCritical : styles.badgeTextWarning
                                                ]}>
                                                    {alert.type === 'critical' ? '위험' : '주의'}
                                                </Text>
                                            </View>
                                        </View>
                                        <Text style={styles.alertTitle}>{alert.title}</Text>
                                        <Text style={styles.alertMessage}>{alert.message}</Text>

                                        {alert.onResolve && (
                                            <TouchableOpacity
                                                style={styles.resolveButton}
                                                onPress={() => {
                                                    Alert.alert(
                                                        '조치 확인',
                                                        '해당 경고에 대한 조치를 완료하시겠습니까?',
                                                        [
                                                            { text: '취소', style: 'cancel' },
                                                            { text: '완료', onPress: alert.onResolve }
                                                        ]
                                                    );
                                                }}
                                            >
                                                <Text style={styles.resolveButtonText}>조치 완료</Text>
                                                <Ionicons name="checkmark" size={16} color="#fff" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            ))
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        height: '80%',
        padding: spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
        paddingBottom: spacing.lg,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    warningIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.danger,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    headerSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    closeButton: {
        padding: 4,
    },
    scrollView: {
        flex: 1,
    },
    alertItem: {
        flexDirection: 'row',
        backgroundColor: colors.surface.dark,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: '#374151',
    },
    alertIcon: {
        marginRight: spacing.md,
        paddingTop: 4,
    },
    iconCritical: {
        opacity: 0.9,
    },
    iconWarning: {
        opacity: 0.9,
    },
    alertContent: {
        flex: 1,
    },
    alertTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    tankName: {
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    badgeCritical: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
    },
    badgeWarning: {
        backgroundColor: 'rgba(245, 158, 11, 0.2)',
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    badgeTextCritical: {
        color: colors.danger,
    },
    badgeTextWarning: {
        color: colors.warning,
    },
    alertTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    alertMessage: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        lineHeight: 20,
        marginBottom: spacing.md,
    },
    resolveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface.lighter,
        paddingVertical: 8,
        borderRadius: borderRadius.md,
        gap: 6,
    },
    resolveButtonText: {
        color: '#fff',
        fontSize: fontSize.sm,
        fontWeight: '600',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: spacing.lg,
    },
    emptyStateText: {
        color: colors.text.muted,
        fontSize: fontSize.md,
    },
});

export default AlertListModal;
