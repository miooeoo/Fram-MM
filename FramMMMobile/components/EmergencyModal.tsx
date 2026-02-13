import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface EmergencyModalProps {
    isOpen: boolean;
    onClose: () => void;
    onResolve: () => void;
}

const EmergencyModal: React.FC<EmergencyModalProps> = ({ isOpen, onClose, onResolve }) => {
    if (!isOpen) return null;

    return (
        <Modal
            transparent
            visible={isOpen}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <LinearGradient
                        colors={['#1f2937', '#111827']}
                        style={styles.modalContent}
                    >
                        <View style={styles.iconContainer}>
                            <View style={[styles.pingDot, { backgroundColor: '#ef4444' }]} />
                            <MaterialIcons name="warning" size={32} color="#ef4444" />
                        </View>

                        <Text style={styles.title}>비상 상황 발생!</Text>
                        <Text style={styles.description}>
                            수조 03의 용존 산소량이 임계치 미만입니다.{"\n"}
                            즉시 조치하시겠습니까?
                        </Text>

                        <View style={styles.dataBox}>
                            <Text style={styles.dataLabel}>현재 수치</Text>
                            <Text style={styles.dataValue}>3.2 mg/L</Text>
                            <Text style={styles.dataAlert}>위험 (Critical)</Text>
                        </View>

                        <View style={styles.buttonGroup}>
                            <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
                                <Text style={styles.cancelButtonText}>나중에</Text>
                            </TouchableOpacity>

                            <TouchableOpacity onPress={onResolve} style={styles.actionButton}>
                                <LinearGradient
                                    colors={['#ef4444', '#dc2626']}
                                    style={styles.actionButtonGradient}
                                >
                                    <MaterialIcons name="build" size={20} color="white" />
                                    <Text style={styles.actionButtonText}>산소 공급기 가동</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#ef4444',
    },
    modalContent: {
        padding: 24,
        alignItems: 'center',
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        position: 'relative',
    },
    pingDot: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 32,
        opacity: 0.2, // Simulate ping with static opacity or animate if desired
    },
    title: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    description: {
        color: '#9ca3af',
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 24,
    },
    dataBox: {
        backgroundColor: 'rgba(239, 68, 68, 0.05)',
        borderRadius: 12,
        padding: 16,
        width: '100%',
        alignItems: 'center',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
    },
    dataLabel: {
        color: '#9ca3af',
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 4,
    },
    dataValue: {
        color: '#ef4444',
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    dataAlert: {
        color: '#ef4444',
        fontSize: 14,
        fontWeight: 'bold',
    },
    buttonGroup: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#374151',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    actionButton: {
        flex: 2,
        borderRadius: 12,
        overflow: 'hidden',
    },
    actionButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
    },
    actionButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default EmergencyModal;
