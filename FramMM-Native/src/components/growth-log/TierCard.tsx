import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../../theme';

interface TierCardProps {
    title: string;
    price: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    isPopular?: boolean;
    onPress: () => void;
}

const TierCard: React.FC<TierCardProps> = ({ title, price, description, icon, isPopular, onPress }) => {
    return (
        <TouchableOpacity
            style={[styles.card, isPopular && styles.activeCard]}
            onPress={onPress}
            activeOpacity={0.9}
        >
            {isPopular && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>BEST</Text>
                </View>
            )}
            <View style={styles.iconContainer}>
                <Ionicons name={icon} size={32} color={isPopular ? colors.primary : colors.text.muted} />
            </View>
            <View style={styles.content}>
                <Text style={[styles.title, isPopular && styles.activeText]}>{title}</Text>
                <Text style={[styles.price, isPopular && styles.activeText]}>{price}<Text style={styles.period}>/월</Text></Text>
                <Text style={styles.description}>{description}</Text>
            </View>
            <View style={[styles.button, isPopular ? styles.activeButton : styles.outlineButton]}>
                <Text style={[styles.buttonText, !isPopular && styles.outlineButtonText]}>
                    {isPopular ? '지금 시작하기' : '선택하기'}
                </Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
        width: 160,
        alignItems: 'center',
        position: 'relative',
        marginRight: spacing.md,
    },
    activeCard: {
        borderColor: colors.primary,
        backgroundColor: '#1E293B', // Slightly lighter dark for active
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    badge: {
        position: 'absolute',
        top: -10,
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    badgeText: {
        color: colors.text.main,
        fontSize: 10,
        fontWeight: 'bold',
    },
    iconContainer: {
        marginBottom: spacing.md,
        marginTop: spacing.sm,
    },
    content: {
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    title: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    price: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    period: {
        fontSize: fontSize.xs,
        color: colors.text.muted,
        fontWeight: 'normal',
    },
    activeText: {
        color: colors.primary,
    },
    description: {
        color: colors.text.muted,
        fontSize: 11,
        textAlign: 'center',
        marginTop: spacing.sm,
        lineHeight: 16,
    },
    button: {
        width: '100%',
        paddingVertical: 8,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        marginTop: 'auto',
    },
    activeButton: {
        backgroundColor: colors.primary,
    },
    outlineButton: {
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    buttonText: {
        color: colors.text.main,
        fontSize: fontSize.xs,
        fontWeight: 'bold',
    },
    outlineButtonText: {
        color: colors.text.muted,
    },
});

export default TierCard;
