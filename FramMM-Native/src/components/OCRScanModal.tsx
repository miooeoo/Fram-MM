/**
 * OCR 스캔 모달 - 사료 성분표 AI 분석
 * 
 * 카메라 뷰(가짜) + 스캔 라인 애니메이션 + 분석 결과 카드
 */

import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OCRScanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onScanComplete: (result: OCRResult) => void;
}

interface OCRResult {
    tryptophan: number;
    lysine: number;
    histidine: number;
    methionine: number;
    protein: number;
    fat: number;
}

const OCRScanModal: React.FC<OCRScanModalProps> = ({
    isOpen,
    onClose,
    onScanComplete,
}) => {
    const [scanPhase, setScanPhase] = useState<'ready' | 'scanning' | 'analyzing' | 'complete'>('ready');
    const scanLineAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const resultSlideAnim = useRef(new Animated.Value(100)).current;

    const mockResult: OCRResult = {
        tryptophan: 0.25,
        lysine: 1.5,
        histidine: 0.8,
        methionine: 0.45,
        protein: 42,
        fat: 8,
    };

    useEffect(() => {
        if (isOpen) {
            setScanPhase('ready');
            scanLineAnim.setValue(0);
            fadeAnim.setValue(0);
            resultSlideAnim.setValue(100);
        }
    }, [isOpen]);

    const startScan = () => {
        setScanPhase('scanning');

        // 스캔 라인 애니메이션 (위에서 아래로 3번 반복)
        Animated.loop(
            Animated.sequence([
                Animated.timing(scanLineAnim, {
                    toValue: 1,
                    duration: 1500,
                    useNativeDriver: true,
                }),
                Animated.timing(scanLineAnim, {
                    toValue: 0,
                    duration: 0,
                    useNativeDriver: true,
                }),
            ]),
            { iterations: 2 }
        ).start(() => {
            // 분석 중 단계
            setScanPhase('analyzing');

            // 2초 후 완료
            setTimeout(() => {
                setScanPhase('complete');

                // 결과 카드 슬라이드 인
                Animated.parallel([
                    Animated.timing(fadeAnim, {
                        toValue: 1,
                        duration: 300,
                        useNativeDriver: true,
                    }),
                    Animated.spring(resultSlideAnim, {
                        toValue: 0,
                        useNativeDriver: true,
                        tension: 50,
                        friction: 8,
                    }),
                ]).start();

                onScanComplete(mockResult);
            }, 2000);
        });
    };

    const scanLineTranslateY = scanLineAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 280],
    });

    if (!isOpen) return null;

    return (
        <Modal
            visible={isOpen}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    {/* 헤더 */}
                    <View style={styles.header}>
                        <View style={styles.headerIcon}>
                            <Ionicons name="scan" size={24} color={colors.accent} />
                        </View>
                        <Text style={styles.title}>사료 성분표 AI 스캔</Text>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.text.muted} />
                        </TouchableOpacity>
                    </View>

                    {/* 카메라 뷰 (가짜) */}
                    <View style={styles.cameraContainer}>
                        {/* 가짜 카메라 배경 */}
                        <View style={styles.cameraView}>
                            {/* 코너 마커 */}
                            <View style={[styles.corner, styles.cornerTL]} />
                            <View style={[styles.corner, styles.cornerTR]} />
                            <View style={[styles.corner, styles.cornerBL]} />
                            <View style={[styles.corner, styles.cornerBR]} />

                            {/* 가이드 텍스트 */}
                            {scanPhase === 'ready' && (
                                <View style={styles.guideContainer}>
                                    <MaterialCommunityIcons name="file-document-outline" size={48} color="rgba(255,255,255,0.3)" />
                                    <Text style={styles.guideText}>성분표를 프레임 안에 위치시키세요</Text>
                                </View>
                            )}

                            {/* 스캔 라인 */}
                            {scanPhase === 'scanning' && (
                                <Animated.View
                                    style={[
                                        styles.scanLine,
                                        { transform: [{ translateY: scanLineTranslateY }] }
                                    ]}
                                />
                            )}

                            {/* 분석 중 표시 */}
                            {scanPhase === 'analyzing' && (
                                <View style={styles.analyzingContainer}>
                                    <View style={styles.loadingDots}>
                                        <Animated.View style={[styles.dot, styles.dot1]} />
                                        <Animated.View style={[styles.dot, styles.dot2]} />
                                        <Animated.View style={[styles.dot, styles.dot3]} />
                                    </View>
                                    <Text style={styles.analyzingText}>AI 분석 중...</Text>
                                    <Text style={styles.analyzingSubtext}>아미노산 성분 추출 중</Text>
                                </View>
                            )}

                            {/* 분석 완료 */}
                            {scanPhase === 'complete' && (
                                <Animated.View
                                    style={[
                                        styles.completeContainer,
                                        {
                                            opacity: fadeAnim,
                                            transform: [{ translateY: resultSlideAnim }]
                                        }
                                    ]}
                                >
                                    <Ionicons name="checkmark-circle" size={48} color={colors.accent} />
                                    <Text style={styles.completeText}>분석 완료!</Text>
                                </Animated.View>
                            )}
                        </View>
                    </View>

                    {/* 결과 카드 */}
                    {scanPhase === 'complete' && (
                        <Animated.View
                            style={[
                                styles.resultCard,
                                {
                                    opacity: fadeAnim,
                                    transform: [{ translateY: resultSlideAnim }]
                                }
                            ]}
                        >
                            <View style={styles.resultHeader}>
                                <MaterialCommunityIcons name="beaker-check" size={20} color={colors.accent} />
                                <Text style={styles.resultTitle}>추출된 성분</Text>
                            </View>

                            <View style={styles.resultGrid}>
                                <View style={styles.resultItem}>
                                    <Text style={styles.resultLabel}>트립토판</Text>
                                    <Text style={styles.resultValue}>{mockResult.tryptophan}%</Text>
                                </View>
                                <View style={styles.resultItem}>
                                    <Text style={styles.resultLabel}>라이신</Text>
                                    <Text style={styles.resultValue}>{mockResult.lysine}%</Text>
                                </View>
                                <View style={styles.resultItem}>
                                    <Text style={styles.resultLabel}>히스티딘</Text>
                                    <Text style={styles.resultValue}>{mockResult.histidine}%</Text>
                                </View>
                                <View style={styles.resultItem}>
                                    <Text style={styles.resultLabel}>메티오닌</Text>
                                    <Text style={styles.resultValue}>{mockResult.methionine}%</Text>
                                </View>
                            </View>

                            <View style={styles.resultDivider} />

                            <View style={styles.resultRow}>
                                <View style={styles.resultMainItem}>
                                    <Text style={styles.resultMainLabel}>조단백</Text>
                                    <Text style={styles.resultMainValue}>{mockResult.protein}%</Text>
                                </View>
                                <View style={styles.resultMainItem}>
                                    <Text style={styles.resultMainLabel}>조지방</Text>
                                    <Text style={styles.resultMainValue}>{mockResult.fat}%</Text>
                                </View>
                            </View>
                        </Animated.View>
                    )}

                    {/* 액션 버튼 */}
                    <View style={styles.actionButtons}>
                        {scanPhase === 'ready' && (
                            <TouchableOpacity style={styles.scanButton} onPress={startScan}>
                                <Ionicons name="camera" size={24} color="#fff" />
                                <Text style={styles.scanButtonText}>스캔 시작</Text>
                            </TouchableOpacity>
                        )}

                        {scanPhase === 'scanning' && (
                            <View style={styles.statusButton}>
                                <Text style={styles.statusButtonText}>스캔 중...</Text>
                            </View>
                        )}

                        {scanPhase === 'analyzing' && (
                            <View style={styles.statusButton}>
                                <Text style={styles.statusButtonText}>분석 중...</Text>
                            </View>
                        )}

                        {scanPhase === 'complete' && (
                            <TouchableOpacity style={styles.completeButton} onPress={onClose}>
                                <Ionicons name="checkmark" size={24} color="#fff" />
                                <Text style={styles.completeButtonText}>사료 정보에 적용</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    modal: {
        width: '100%',
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    headerIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        flex: 1,
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginLeft: spacing.md,
    },
    closeButton: {
        padding: spacing.sm,
    },
    cameraContainer: {
        marginBottom: spacing.lg,
    },
    cameraView: {
        height: 280,
        backgroundColor: '#1a1a2e',
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    corner: {
        position: 'absolute',
        width: 30,
        height: 30,
        borderColor: colors.accent,
    },
    cornerTL: {
        top: 20,
        left: 20,
        borderTopWidth: 3,
        borderLeftWidth: 3,
    },
    cornerTR: {
        top: 20,
        right: 20,
        borderTopWidth: 3,
        borderRightWidth: 3,
    },
    cornerBL: {
        bottom: 20,
        left: 20,
        borderBottomWidth: 3,
        borderLeftWidth: 3,
    },
    cornerBR: {
        bottom: 20,
        right: 20,
        borderBottomWidth: 3,
        borderRightWidth: 3,
    },
    guideContainer: {
        alignItems: 'center',
    },
    guideText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: fontSize.sm,
        marginTop: spacing.md,
    },
    scanLine: {
        position: 'absolute',
        left: 20,
        right: 20,
        height: 3,
        backgroundColor: colors.accent,
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 10,
    },
    analyzingContainer: {
        alignItems: 'center',
    },
    loadingDots: {
        flexDirection: 'row',
        marginBottom: spacing.md,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: colors.accent,
        marginHorizontal: 4,
    },
    dot1: { opacity: 0.4 },
    dot2: { opacity: 0.7 },
    dot3: { opacity: 1 },
    analyzingText: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    analyzingSubtext: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 4,
    },
    completeContainer: {
        alignItems: 'center',
    },
    completeText: {
        color: colors.accent,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        marginTop: spacing.md,
    },
    resultCard: {
        backgroundColor: colors.surface.lighter,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: colors.accent,
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    resultTitle: {
        color: colors.accent,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    resultGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    resultItem: {
        width: '48%',
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.md,
        padding: spacing.md,
    },
    resultLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
    },
    resultValue: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginTop: 2,
    },
    resultDivider: {
        height: 1,
        backgroundColor: colors.gray[700],
        marginVertical: spacing.md,
    },
    resultRow: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    resultMainItem: {
        flex: 1,
        alignItems: 'center',
    },
    resultMainLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
    },
    resultMainValue: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    actionButtons: {},
    scanButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.accent,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        gap: spacing.sm,
    },
    scanButtonText: {
        color: '#fff',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    statusButton: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.gray[600],
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
    },
    statusButtonText: {
        color: colors.text.muted,
        fontSize: fontSize.md,
    },
    completeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.accent,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        gap: spacing.sm,
    },
    completeButtonText: {
        color: '#fff',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
});

export default OCRScanModal;
