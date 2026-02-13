import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

interface ConnectionStatusProps {
    isConnected: boolean;
    lastUpdated?: string;
}

/**
 * 오프라인 상태 배너 컴포넌트
 * 농장 환경에서 인터넷 연결이 불안정할 수 있으므로,
 * 사용자에게 현재 연결 상태를 명확히 표시합니다.
 */
const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
    isConnected,
    lastUpdated = '알 수 없음'
}) => {
    // 연결되어 있으면 아무것도 표시하지 않음
    if (isConnected) return null;

    return (
        <View style={styles.container}>
            <View style={styles.iconContainer}>
                <Ionicons
                    name="cloud-offline"
                    size={16}
                    color={colors.warning}
                />
            </View>
            <Text style={styles.text}>
                오프라인 모드 - 마지막 업데이트: {lastUpdated}
            </Text>
            <View style={styles.dot} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.warning}1A`, // 20% opacity
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        marginHorizontal: spacing.lg,
        marginBottom: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: `${colors.warning}33`, // 20% opacity
    },
    iconContainer: {
        marginRight: spacing.sm,
    },
    text: {
        flex: 1,
        color: colors.warning,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.warning,
        opacity: 0.6,
    },
});

export default ConnectionStatus;
