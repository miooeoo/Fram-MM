import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

interface SaltDosingModalProps {
    isVisible: boolean;
    nitriteLevel: number; // ppm
    onClose: () => void;
    onApprove: () => void;
}

export default function SaltDosingModal({ isVisible, nitriteLevel, onClose, onApprove }: SaltDosingModalProps) {
    const saltNeeded = (nitriteLevel * 6).toFixed(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const fadeAnim = new Animated.Value(0);

    useEffect(() => {
        if (isVisible) {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }).start();
        }
    }, [isVisible]);

    const handleApprove = () => {
        setIsProcessing(true);
        setTimeout(() => {
            setIsProcessing(false);
            onApprove();
        }, 1500);
    };

    return (
        <Modal
            visible={isVisible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Animated.View style={[styles.modalContent, { opacity: fadeAnim }]}>
                    <View style={styles.header}>
                        <View style={styles.warningIcon}>
                            <Ionicons name="warning" size={32} color={colors.danger} />
                        </View>
                        <Text style={styles.title}>아질산 위기 대응 (소금 투입)</Text>
                        <Text style={styles.subtitle}>길항작용을 통한 아질산 독성 중화</Text>
                    </View>

                    <View style={styles.statusBox}>
                        <View style={styles.statusItem}>
                            <Text style={styles.statusLabel}>현재 아질산(NO2)</Text>
                            <Text style={styles.statusValue}>{nitriteLevel} ppm</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={24} color={colors.gray[600]} />
                        <View style={styles.statusItem}>
                            <Text style={styles.statusLabel}>필요 소금량 (Cl-)</Text>
                            <Text style={[styles.statusValue, { color: colors.accent }]}>{saltNeeded} ppm</Text>
                        </View>
                    </View>

                    <View style={styles.logicCard}>
                        <Text style={styles.logicTitle}>📌 중화 로직 (Algorithm)</Text>
                        <Text style={styles.logicText}>
                            염화이온(Cl-)이 아질산(NO2-)의 흡수를 방해하여 어류의 혈액 변성(갈색혈병)을 방지합니다.
                        </Text>
                        <View style={styles.formulaBox}>
                            <Text style={styles.formula}>NO2 : Cl = 1 : 6 비율 적용</Text>
                        </View>
                    </View>

                    {isProcessing ? (
                        <View style={styles.processingBox}>
                            <Text style={styles.processingText}>📡 자동 디스펜서 가동 중...</Text>
                            <View style={styles.progressRail}>
                                <Animated.View style={styles.progressBar} />
                            </View>
                        </View>
                    ) : (
                        <View style={styles.buttonContainer}>
                            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                                <Text style={styles.cancelButtonText}>취소</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.approveButton} onPress={handleApprove}>
                                <Text style={styles.approveButtonText}>투입 승인</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        padding: 24,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    warningIcon: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: `${colors.danger}20`,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        color: colors.text.main,
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    subtitle: {
        color: colors.text.muted,
        fontSize: 14,
        marginTop: 4,
    },
    statusBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface.dark,
        padding: 20,
        borderRadius: borderRadius.lg,
        marginBottom: 20,
    },
    statusItem: {
        alignItems: 'center',
        flex: 1,
    },
    statusLabel: {
        color: colors.text.muted,
        fontSize: 12,
        marginBottom: 8,
    },
    statusValue: {
        color: colors.text.main,
        fontSize: 22,
        fontWeight: 'bold',
    },
    logicCard: {
        backgroundColor: `${colors.primary}10`,
        padding: 16,
        borderRadius: borderRadius.md,
        marginBottom: 24,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
    },
    logicTitle: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    logicText: {
        color: colors.text.muted,
        fontSize: 13,
        lineHeight: 18,
    },
    formulaBox: {
        marginTop: 10,
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 8,
        borderRadius: 4,
        alignItems: 'center',
    },
    formula: {
        color: colors.accent,
        fontWeight: 'bold',
        fontSize: 14,
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.surface.lighter,
        alignItems: 'center',
    },
    cancelButtonText: {
        color: colors.text.main,
        fontWeight: '600',
    },
    approveButton: {
        flex: 2,
        paddingVertical: 14,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.primary,
        alignItems: 'center',
    },
    approveButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    processingBox: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    processingText: {
        color: colors.accent,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    progressRail: {
        width: '100%',
        height: 6,
        backgroundColor: colors.surface.dark,
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBar: {
        width: '70%', // Demo animation normally would use Animated.timing
        height: '100%',
        backgroundColor: colors.accent,
    }
});
