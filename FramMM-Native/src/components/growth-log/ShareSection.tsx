import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../../theme';

const ShareSection: React.FC = () => {
    return (
        <View style={styles.shareSection}>
            <TouchableOpacity style={styles.shareButton} activeOpacity={0.9}>
                <Ionicons name="shield-checkmark" size={24} color={colors.text.main} />
                <Text style={styles.shareButtonText}>수질 인증샷 생성</Text>
            </TouchableOpacity>
            <Text style={styles.shareDescription}>
                NotebookLM Claude 및 128명의 서포터가 함께 검증함. 이 인증서를 공유하면 시장 가치가 최대 15% 상승합니다.
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    shareSection: { marginTop: 'auto', paddingTop: spacing.lg },
    shareButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: borderRadius.xl, paddingVertical: spacing.lg, gap: spacing.md, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 8 },
    shareButtonText: { color: colors.text.main, fontSize: fontSize.md, fontWeight: 'bold' },
    shareDescription: { color: "#6b7280", fontSize: fontSize.xs, textAlign: 'center', marginTop: spacing.md, paddingHorizontal: spacing.xl, lineHeight: 18 },
});

export default ShareSection;
