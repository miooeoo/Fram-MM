import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../../theme';
import { handleNumberChange } from '../../utils/numberUtils';

interface FarmSettingsProps {
    stockingCount: string;
    setStockingCount: (val: string) => void;
    targetWeight: string;
    setTargetWeight: (val: string) => void;
    manualFcr: string;
    setManualFcr: (val: string) => void;
    calculatedFcr: number | null;
}

const FarmSettings: React.FC<FarmSettingsProps> = ({
    stockingCount,
    setStockingCount,
    targetWeight,
    setTargetWeight,
    manualFcr,
    setManualFcr,
    calculatedFcr,
}) => {
    return (
        <View style={styles.section}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>양식 환경 설정</Text>
                <Ionicons name="settings-outline" size={20} color={colors.text.muted} />
            </View>
            <View style={styles.inputCard}>
                <View style={styles.inputRow}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>입식 수량 (마리)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                value={stockingCount}
                                onChangeText={(t) => handleNumberChange(t, setStockingCount)}
                                placeholder="100,000"
                                placeholderTextColor={"#4b5563"}
                                keyboardType="numeric"
                            />
                        </View>
                    </View>
                </View>
                <View style={styles.inputRow}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>목표 출하 중량 (g)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                value={targetWeight}
                                onChangeText={(t) => handleNumberChange(t, setTargetWeight)}
                                placeholder="15"
                                placeholderTextColor={"#4b5563"}
                                keyboardType="numeric"
                            />
                            <Text style={styles.inputUnit}>g</Text>
                        </View>
                    </View>
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>FCR (사료계수)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={[styles.input, calculatedFcr ? styles.inputHighlight : {}]}
                                value={calculatedFcr ? calculatedFcr.toString() : manualFcr}
                                onChangeText={(t) => !calculatedFcr && handleNumberChange(t, setManualFcr)}
                                placeholder="3.25"
                                placeholderTextColor={"#4b5563"}
                                keyboardType="numeric"
                                editable={!calculatedFcr}
                            />
                            {calculatedFcr && <Text style={styles.autoBadge}>자동</Text>}
                        </View>
                    </View>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    section: { marginBottom: spacing.xl },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
    sectionTitle: { color: colors.text.main, fontSize: fontSize.lg, fontWeight: 'bold' },
    inputCard: { backgroundColor: colors.surface.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: "#374151" },
    inputRow: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.lg },
    inputContainer: { flex: 1 },
    inputLabel: { color: "#9ca3af", fontSize: fontSize.sm, marginBottom: spacing.sm },
    inputWrapper: { position: 'relative' },
    input: { backgroundColor: colors.surface.dark, borderWidth: 1, borderColor: "#4b5563", borderRadius: borderRadius.lg, padding: spacing.md, fontSize: fontSize.md, color: colors.text.main },
    inputUnit: { position: 'absolute', right: 12, top: '50%', transform: [{ translateY: -8 }], color: "#6b7280", fontSize: fontSize.sm },
    inputHighlight: { borderColor: colors.primary, backgroundColor: `${colors.primary}10` },
    autoBadge: { position: 'absolute', right: 12, top: 8, backgroundColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, color: colors.text.main, fontSize: 10, fontWeight: 'bold', overflow: 'hidden' },
});

export default FarmSettings;
