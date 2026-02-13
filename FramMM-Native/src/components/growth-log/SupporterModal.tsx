import React from 'react';
import { View, Text, Modal, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../../theme';
import TierCard from './TierCard';

interface SupporterModalProps {
    visible: boolean;
    onClose: () => void;
}

const SupporterModal: React.FC<SupporterModalProps> = ({ visible, onClose }) => {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.title}>농부 님의 진성 팬 되기</Text>
                            <Text style={styles.subtitle}>1,000명의 True Fan이 농업을 바꿉니다</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text.muted} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardsContainer}>
                        <TierCard
                            title="새싹 팬"
                            price="₩5,000"
                            description="성장 일지 열람 및 응원 댓글 작성"
                            icon="leaf-outline"
                            onPress={() => { }}
                        />
                        <TierCard
                            title="수확 파트너"
                            price="₩15,000"
                            description="수확물 우선 예약 및 특별 할인 쿠폰"
                            icon="basket-outline"
                            isPopular={true}
                            onPress={() => { }}
                        />
                        <TierCard
                            title="팜 엔젤"
                            price="₩50,000"
                            description="농장 체험 초대 및 체험단 자격 부여"
                            icon="heart-circle-outline"
                            onPress={() => { }}
                        />
                    </ScrollView>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            * 모든 후원금은 투명하게 농장 운영 및 품질 향상에 사용됩니다.
                            {'\n'}* 언제든지 구독을 해지할 수 있습니다.
                        </Text>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: 24, // borderRadius.xxl replacement
        borderTopRightRadius: 24, // borderRadius.xxl replacement
        padding: spacing.xl,
        minHeight: '50%',
        paddingBottom: 24, // spacing.xxl replacement (using number or define locally)
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing.xl,
    },
    title: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    subtitle: {
        color: colors.primary,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    closeButton: {
        padding: 4,
    },
    cardsContainer: {
        paddingRight: spacing.xl,
        paddingBottom: spacing.lg,
    },
    footer: {
        marginTop: spacing.md,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.gray[700],
    },
    footerText: {
        color: colors.gray[500],
        fontSize: 11,
        lineHeight: 16,
        textAlign: 'center',
    },
});

export default SupporterModal;
