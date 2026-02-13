import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius, fontSize } from '../../theme';
import { handleNumberChange } from '../../utils/numberUtils';

interface DailyInputProps {
    feedAmount: string;
    setFeedAmount: (val: string) => void;
    avgWeight: string;
    setAvgWeight: (val: string) => void;
    prevWeight: string;
    setPrevWeight: (val: string) => void;
    onSave: () => void;
}

const DailyInput: React.FC<DailyInputProps> = ({
    feedAmount,
    setFeedAmount,
    avgWeight,
    setAvgWeight,
    prevWeight,
    setPrevWeight,
    onSave,
}) => {
    const [isLoading, setIsLoading] = useState(false);

    const handleSave = () => {
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            onSave();
        }, 1000);
    };

    return (
        <View style={styles.section}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>일일 기록</Text>
                <View style={styles.dateBadge}>
                    <Text style={styles.dateBadgeText}>오늘, 10월 24일</Text>
                </View>
            </View>

            <View style={styles.inputCard}>
                <View style={styles.inputRow}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>사료 투입량 (kg)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                value={feedAmount}
                                onChangeText={(t) => handleNumberChange(t, setFeedAmount)}
                                placeholder="120"
                                placeholderTextColor={"#4b5563"}
                                keyboardType="numeric"
                            />
                            <Text style={styles.inputUnit}>kg</Text>
                        </View>
                    </View>
                </View>
                <View style={styles.inputRow}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>이전 평균 중량 (g)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                value={prevWeight}
                                onChangeText={(t) => handleNumberChange(t, setPrevWeight)}
                                placeholder="선택"
                                placeholderTextColor={"#4b5563"}
                                keyboardType="numeric"
                            />
                            <Text style={styles.inputUnit}>g</Text>
                        </View>
                    </View>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>현재 평균 중량 (g)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                value={avgWeight}
                                onChangeText={(t) => handleNumberChange(t, setAvgWeight)}
                                placeholder="450"
                                placeholderTextColor={"#4b5563"}
                                keyboardType="numeric"
                            />
                            <Text style={styles.inputUnit}>g</Text>
                        </View>
                    </View>
                </View>
                <TouchableOpacity
                    style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
                    activeOpacity={0.8}
                    onPress={handleSave}
                    disabled={isLoading}
                >
                    <Text style={styles.saveButtonText}>
                        {isLoading ? "저장 중..." : "기록 저장"}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    section: { marginBottom: spacing.xl },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
    sectionTitle: { color: colors.text.main, fontSize: fontSize.lg, fontWeight: 'bold' },
    dateBadge: { backgroundColor: `${colors.primary}1A`, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: borderRadius.sm },
    dateBadgeText: { color: colors.primary, fontSize: fontSize.xs, fontWeight: '500' },
    inputCard: { backgroundColor: colors.surface.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: "#374151" },
    inputRow: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.lg },
    inputContainer: { flex: 1 },
    inputLabel: { color: "#9ca3af", fontSize: fontSize.sm, marginBottom: spacing.sm },
    inputWrapper: { position: 'relative' },
    input: { backgroundColor: colors.surface.dark, borderWidth: 1, borderColor: "#4b5563", borderRadius: borderRadius.lg, padding: spacing.md, fontSize: fontSize.md, color: colors.text.main },
    inputUnit: { position: 'absolute', right: 12, top: '50%', transform: [{ translateY: -8 }], color: "#6b7280", fontSize: fontSize.sm },
    saveButton: { backgroundColor: colors.surface.lighter, borderRadius: borderRadius.lg, paddingVertical: spacing.md, alignItems: 'center' },
    saveButtonText: { color: colors.text.main, fontSize: fontSize.sm, fontWeight: 'bold' },
    saveButtonDisabled: { opacity: 0.7 },
});

export default DailyInput;
