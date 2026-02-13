import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TextInput,
    TouchableOpacity,
    ScrollView,
    KeyboardAvoidingView,
    Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { useBusiness, BusinessData } from '../context/BusinessContext';

interface Props {
    isVisible: boolean;
    onClose: () => void;
}

export default function BusinessEditModal({ isVisible, onClose }: Props) {
    const { businessData, updateBusinessData } = useBusiness();
    const [formData, setFormData] = useState<BusinessData>(businessData);

    useEffect(() => {
        if (isVisible) {
            setFormData(businessData); // 모달 열릴 때 최신 데이터로 초기화
        }
    }, [isVisible, businessData]);

    const handleSave = () => {
        // 저장 시점에 모든 숫자 필드를 확실히 number로 변환하여 에러 방지
        const finalData: BusinessData = {
            ...formData,
            netProfit: Number(formData.netProfit) || 0,
            targetFcr: Number(formData.targetFcr) || 0,
            currentFcr: Number(formData.currentFcr) || 0,
            costSaved: Number(formData.costSaved) || 0,
        };
        updateBusinessData(finalData);
        onClose();
    };

    const handleChange = (key: keyof BusinessData, value: string) => {
        if (key === 'bepDate' || key === 'insightMessage') {
            setFormData(prev => ({ ...prev, [key]: value }));
        } else {
            // 소수점 입력을 위해 문자열 입력을 허용 (정규식 검증)
            if (/^\d*\.?\d*$/.test(value)) {
                let updatedData = { ...formData };
                // 모달 내부 상태는 문자열 그대로 유지 (마침표 보존)
                (updatedData as any)[key] = value;

                const numValue = parseFloat(value);
                if (key === 'currentFcr' && !isNaN(numValue) && numValue > 0) {
                    const baseProfit = 25000000;
                    const targetProfit = 53792500;
                    const ratio = (3.5 - numValue) / (3.5 - 2.6);
                    updatedData.netProfit = Math.floor(baseProfit + (targetProfit - baseProfit) * ratio);
                    updatedData.costSaved = Math.max(0, Math.floor((3.5 - numValue) * 15000000));
                }
                setFormData(updatedData);
            }
        }
    };

    return (
        <Modal
            visible={isVisible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalOverlay}
            >
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <Text style={styles.title}>경영 데이터 설정</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text.muted} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.formContainer}>
                        <InputField
                            label="예상 순수익 (원)"
                            value={formData.netProfit.toString()}
                            onChangeText={(text: string) => handleChange('netProfit', text)}
                            keyboardType="numeric"
                        />
                        <View style={styles.row}>
                            <InputField
                                label="목표 FCR"
                                value={formData.targetFcr.toString()}
                                onChangeText={(text: string) => handleChange('targetFcr', text)}
                                keyboardType="numeric"
                                containerStyle={{ flex: 1, marginRight: spacing.sm }}
                            />
                            <InputField
                                label="현재 FCR"
                                value={formData.currentFcr.toString()}
                                onChangeText={(text: string) => handleChange('currentFcr', text)}
                                keyboardType="numeric"
                                containerStyle={{ flex: 1, marginLeft: spacing.sm }}
                            />
                        </View>
                        <InputField
                            label="BEP 예상일 (YYYY-MM-DD)"
                            value={formData.bepDate}
                            onChangeText={(text: string) => handleChange('bepDate', text)}
                        />
                        <InputField
                            label="비용 절감액 (원)"
                            value={formData.costSaved.toString()}
                            onChangeText={(text: string) => handleChange('costSaved', text)}
                            keyboardType="numeric"
                        />
                        <InputField
                            label="인사이트 메시지"
                            value={formData.insightMessage}
                            onChangeText={(text: string) => handleChange('insightMessage', text)}
                            multiline
                        />
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                            <Text style={styles.cancelButtonText}>취소</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                            <Text style={styles.saveButtonText}>데이터 적용</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

// 헬퍼 컴포넌트: 입력 필드
interface InputFieldProps {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
    multiline?: boolean;
    containerStyle?: any;
}

const InputField = ({
    label,
    value,
    onChangeText,
    keyboardType = 'default',
    multiline = false,
    containerStyle = {}
}: InputFieldProps) => (
    <View style={[styles.inputGroup, containerStyle]}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
            style={[styles.input, multiline && styles.textArea]}
            value={value}
            onChangeText={onChangeText}
            keyboardType={keyboardType}
            placeholderTextColor={colors.gray[600]}
            multiline={multiline}
        />
    </View>
);

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        height: '80%', // 화면의 80% 높이
        padding: spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
        paddingBottom: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[800],
    },
    title: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    closeButton: {
        padding: 4,
    },
    formContainer: {
        flex: 1,
    },
    row: {
        flexDirection: 'row',
    },
    inputGroup: {
        marginBottom: spacing.lg,
    },
    label: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.xs,
    },
    input: {
        backgroundColor: colors.surface.dark,
        borderWidth: 1,
        borderColor: colors.gray[700],
        borderRadius: borderRadius.md,
        padding: spacing.md,
        color: colors.text.main,
        fontSize: fontSize.md,
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    footer: {
        flexDirection: 'row',
        marginTop: spacing.lg,
        gap: spacing.md,
    },
    cancelButton: {
        flex: 1,
        padding: spacing.md,
        backgroundColor: colors.surface.lighter,
        borderRadius: borderRadius.md,
        alignItems: 'center',
    },
    cancelButtonText: {
        color: colors.text.muted,
        fontWeight: 'bold',
    },
    saveButton: {
        flex: 1,
        padding: spacing.md,
        backgroundColor: colors.primary,
        borderRadius: borderRadius.md,
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});
