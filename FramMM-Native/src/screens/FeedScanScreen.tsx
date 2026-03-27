/**
 * 사료 스캔 및 관리 화면
 * 
 * 기능:
 * - 바코드 스캔으로 사료 조회
 * - 시험성적서 사진 촬영 → AI OCR
 * - 영양소 결핍 분석
 * - 급이 기록
 */

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    ActivityIndicator,
    Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme';
import api from '../services/api';
import OCRScanModal from '../components/OCRScanModal';
import SubscriptionGuard from '../components/SubscriptionGuard';

// Theme compatibility mapping
const theme = {
    primary: { main: colors.primary, dark: '#2563EB' },
    text: { primary: colors.text.main, secondary: colors.text.muted, tertiary: colors.gray[500] },
    status: { ...colors.status, danger: colors.status.critical },
    surface: { background: colors.surface.dark, card: colors.surface.card, elevated: colors.surface.lighter, input: colors.surface.card }
};

interface FeedData {
    id: string;
    brand: string;
    productName: string;
    protein: number;
    fat: number;
    aminoAcids: {
        tryptophan?: number;
        lysine?: number;
        histidine?: number;
        methionine?: number;
    };
}

interface DeficiencyAnalysis {
    overallStatus: 'ADEQUATE' | 'MARGINAL' | 'DEFICIENT';
    deficiencies: Array<{
        nutrient: string;
        current: number;
        required: number;
        potentialDisease: string;
    }>;
    diseaseRisks: string[];
}

interface FeedScanScreenProps {
    route: { params: { tankId: string; tankName: string } };
    navigation: any;
}

export default function FeedScanScreen({ route, navigation }: FeedScanScreenProps) {
    const { tankId, tankName } = route.params;

    const [barcode, setBarcode] = useState('');
    const [isScanning, setIsScanning] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [feedData, setFeedData] = useState<FeedData | null>(null);
    const [deficiencyAnalysis, setDeficiencyAnalysis] = useState<DeficiencyAnalysis | null>(null);
    const [certificateImage, setCertificateImage] = useState<string | null>(null);
    const [feedAmount, setFeedAmount] = useState('');
    const [showOCRModal, setShowOCRModal] = useState(false);

    // 바코드 수동 입력 검색
    const handleBarcodeSearch = async () => {
        if (!barcode.trim()) {
            Alert.alert('알림', '바코드를 입력해주세요');
            return;
        }

        setIsScanning(true);
        try {
            const result = await api.feed.lookupBarcode(barcode);

            if (result.found) {
                setFeedData(result.data || null);
                setDeficiencyAnalysis(result.deficiencyAnalysis || null);
            } else {
                Alert.alert(
                    '사료 미등록',
                    result.message,
                    [
                        { text: '취소' },
                        { text: '시험성적서 스캔', onPress: pickCertificateImage }
                    ]
                );
            }
        } catch (error) {
            console.error('바코드 검색 오류:', error);
            Alert.alert('오류', '바코드 검색에 실패했습니다');
        } finally {
            setIsScanning(false);
        }
    };

    // 시험성적서 이미지 선택
    const pickCertificateImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('권한 필요', '갤러리 접근 권한이 필요합니다');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setCertificateImage(result.assets[0].uri);
            analyzeCertificate(result.assets[0].uri);
        }
    };

    // 카메라로 시험성적서 촬영
    const takeCertificatePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('권한 필요', '카메라 접근 권한이 필요합니다');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setCertificateImage(result.assets[0].uri);
            analyzeCertificate(result.assets[0].uri);
        }
    };

    // AI OCR 분석
    const analyzeCertificate = async (imageUri: string) => {
        setIsAnalyzing(true);
        try {
            const result = await api.feed.analyzeCertificate(imageUri);

            if (result.success) {
                // 분석 결과를 FeedData 형식으로 변환
                const data = result.data;
                setFeedData({
                    id: '',
                    brand: data.product_info?.brand || '알 수 없음',
                    productName: data.product_info?.product_name || '분석된 사료',
                    protein: data.proximate_analysis?.protein_percent || 0,
                    fat: data.proximate_analysis?.fat_percent || 0,
                    aminoAcids: data.amino_acids || {},
                });
                setDeficiencyAnalysis(result.deficiencyAnalysis);

                Alert.alert('분석 완료', '시험성적서 분석이 완료되었습니다');
            } else {
                Alert.alert('분석 실패', result.error || '이미지 분석에 실패했습니다');
            }
        } catch (error) {
            console.error('시험성적서 분석 오류:', error);
            Alert.alert('오류', 'AI 분석에 실패했습니다');
        } finally {
            setIsAnalyzing(false);
        }
    };

    // 급이 기록
    const handleFeedingRecord = async () => {
        if (!feedData?.id || !feedAmount) {
            Alert.alert('알림', '사료와 급이량을 입력해주세요');
            return;
        }

        try {
            await api.feed.recordFeeding({
                tankId,
                feedId: feedData.id,
                amountKg: parseFloat(feedAmount),
                method: 'manual',
            });

            Alert.alert('기록 완료', '급이 기록이 저장되었습니다');
            setFeedAmount('');
        } catch (error) {
            console.error('급이 기록 오류:', error);
            Alert.alert('오류', '급이 기록에 실패했습니다');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'ADEQUATE': return theme.status.normal;
            case 'MARGINAL': return theme.status.warning;
            case 'DEFICIENT': return theme.status.danger;
            default: return theme.text.secondary;
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'ADEQUATE': return '적정';
            case 'MARGINAL': return '경계';
            case 'DEFICIENT': return '결핍';
            default: return '알 수 없음';
        }
    };

    return (
        <ScrollView style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={theme.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>사료 관리</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.tankInfo}>
                <MaterialCommunityIcons name="fish" size={20} color={theme.primary.main} />
                <Text style={styles.tankName}>{tankName}</Text>
            </View>

            {/* 바코드 입력 */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>바코드 스캔</Text>
                <View style={styles.barcodeInputContainer}>
                    <TextInput
                        style={styles.barcodeInput}
                        placeholder="바코드 번호 입력"
                        value={barcode}
                        onChangeText={setBarcode}
                        keyboardType="number-pad"
                        placeholderTextColor={theme.text.tertiary}
                    />
                    <TouchableOpacity
                        style={styles.scanButton}
                        onPress={handleBarcodeSearch}
                        disabled={isScanning}
                    >
                        {isScanning ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <MaterialCommunityIcons name="magnify" size={24} color="#fff" />
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            {/* 시험성적서 스캔 */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>시험성적서 AI 분석</Text>
                <View style={styles.certificateButtons}>
                    <TouchableOpacity
                        style={styles.certificateButton}
                        onPress={takeCertificatePhoto}
                    >
                        <MaterialCommunityIcons name="camera" size={28} color={theme.primary.main} />
                        <Text style={styles.certificateButtonText}>사진 촬영</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.certificateButton}
                        onPress={pickCertificateImage}
                    >
                        <MaterialCommunityIcons name="image" size={28} color={theme.primary.main} />
                        <Text style={styles.certificateButtonText}>갤러리</Text>
                    </TouchableOpacity>
                </View>

                {/* AI 성분표 스캔 버튼 */}
                <SubscriptionGuard lockMessage="AI 기반 성분표 자동 스캔 및 결핍 분석 기능은 프리미엄 요금제에서 제공됩니다.">
                    <TouchableOpacity
                        style={styles.ocrScanButton}
                        onPress={() => setShowOCRModal(true)}
                    >
                        <MaterialCommunityIcons name="scan-helper" size={24} color="#fff" />
                        <Text style={styles.ocrScanButtonText}>📷 성분표 촬영 (AI 스캔)</Text>
                    </TouchableOpacity>
                </SubscriptionGuard>

                {isAnalyzing && (
                    <View style={styles.analyzingContainer}>
                        <ActivityIndicator size="large" color={theme.primary.main} />
                        <Text style={styles.analyzingText}>AI 분석 중...</Text>
                    </View>
                )}

                {certificateImage && !isAnalyzing && (
                    <Image source={{ uri: certificateImage }} style={styles.certificatePreview} />
                )}
            </View>

            {/* 사료 정보 */}
            {feedData && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>사료 정보</Text>
                    <View style={styles.feedCard}>
                        <Text style={styles.feedBrand}>{feedData.brand}</Text>
                        <Text style={styles.feedName}>{feedData.productName}</Text>

                        <View style={styles.nutrientGrid}>
                            <View style={styles.nutrientItem}>
                                <Text style={styles.nutrientLabel}>단백질</Text>
                                <Text style={styles.nutrientValue}>{feedData.protein}%</Text>
                            </View>
                            <View style={styles.nutrientItem}>
                                <Text style={styles.nutrientLabel}>지방</Text>
                                <Text style={styles.nutrientValue}>{feedData.fat}%</Text>
                            </View>
                            {feedData.aminoAcids.tryptophan !== undefined && (
                                <View style={styles.nutrientItem}>
                                    <Text style={styles.nutrientLabel}>트립토판</Text>
                                    <Text style={styles.nutrientValue}>{feedData.aminoAcids.tryptophan}%</Text>
                                </View>
                            )}
                            {feedData.aminoAcids.lysine !== undefined && (
                                <View style={styles.nutrientItem}>
                                    <Text style={styles.nutrientLabel}>리신</Text>
                                    <Text style={styles.nutrientValue}>{feedData.aminoAcids.lysine}%</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>
            )}

            {/* 영양소 결핍 분석 */}
            {deficiencyAnalysis && (
                <View style={styles.section}>
                    <View style={styles.analysisHeader}>
                        <Text style={styles.sectionTitle}>영양 분석</Text>
                        <View style={[
                            styles.statusBadge,
                            { backgroundColor: getStatusColor(deficiencyAnalysis.overallStatus) + '20' }
                        ]}>
                            <Text style={[
                                styles.statusText,
                                { color: getStatusColor(deficiencyAnalysis.overallStatus) }
                            ]}>
                                {getStatusText(deficiencyAnalysis.overallStatus)}
                            </Text>
                        </View>
                    </View>

                    {deficiencyAnalysis.deficiencies.length > 0 && (
                        <View style={styles.deficiencyList}>
                            {deficiencyAnalysis.deficiencies.map((def, idx) => (
                                <View key={idx} style={styles.deficiencyItem}>
                                    <MaterialCommunityIcons
                                        name="alert-circle"
                                        size={20}
                                        color={theme.status.danger}
                                    />
                                    <View style={styles.deficiencyInfo}>
                                        <Text style={styles.deficiencyNutrient}>
                                            {def.nutrient} 결핍
                                        </Text>
                                        <Text style={styles.deficiencyDetail}>
                                            현재 {def.current}% / 권장 {def.required}%
                                        </Text>
                                        <Text style={styles.diseaseRisk}>
                                            ⚠️ {def.potentialDisease} 위험
                                        </Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}

                    {deficiencyAnalysis.deficiencies.length === 0 && (
                        <View style={styles.okMessage}>
                            <MaterialCommunityIcons
                                name="check-circle"
                                size={24}
                                color={theme.status.normal}
                            />
                            <Text style={styles.okText}>
                                필수 아미노산이 충분합니다
                            </Text>
                        </View>
                    )}
                </View>
            )}

            {/* 급이 기록 */}
            {feedData?.id && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>급이 기록</Text>
                    <View style={styles.feedingInputContainer}>
                        <TextInput
                            style={styles.feedingInput}
                            placeholder="급이량 (kg)"
                            value={feedAmount}
                            onChangeText={setFeedAmount}
                            keyboardType="decimal-pad"
                            placeholderTextColor={theme.text.tertiary}
                        />
                        <TouchableOpacity
                            style={styles.feedingButton}
                            onPress={handleFeedingRecord}
                        >
                            <Text style={styles.feedingButtonText}>기록</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            <View style={{ height: 40 }} />

            {/* OCR 스캔 모달 */}
            <OCRScanModal
                isOpen={showOCRModal}
                onClose={() => setShowOCRModal(false)}
                onScanComplete={(result) => {
                    // OCR 결과를 feedData에 적용
                    setFeedData({
                        id: 'ocr-' + Date.now(),
                        brand: 'AI 분석',
                        productName: '스캔된 사료 성분표',
                        protein: result.protein,
                        fat: result.fat,
                        aminoAcids: {
                            tryptophan: result.tryptophan,
                            lysine: result.lysine,
                            histidine: result.histidine,
                            methionine: result.methionine,
                        },
                    });
                    setShowOCRModal(false);
                    Alert.alert(
                        '✅ 분석 완료',
                        `트립토판 ${result.tryptophan}%, 라이신 ${result.lysine}% 추출됨`,
                        [{ text: '확인' }]
                    );
                }}
            />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.surface.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 60,
        paddingBottom: 16,
        backgroundColor: theme.surface.card,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.text.primary,
    },
    tankInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: theme.primary.main + '10',
    },
    tankName: {
        fontSize: 16,
        fontWeight: '500',
        color: theme.primary.main,
        marginLeft: 8,
    },
    section: {
        marginTop: 20,
        marginHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.text.primary,
        marginBottom: 12,
    },
    barcodeInputContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    barcodeInput: {
        flex: 1,
        backgroundColor: theme.surface.card,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: theme.text.primary,
    },
    scanButton: {
        backgroundColor: theme.primary.main,
        borderRadius: 8,
        width: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    certificateButtons: {
        flexDirection: 'row',
        gap: 16,
    },
    certificateButton: {
        flex: 1,
        backgroundColor: theme.surface.card,
        borderRadius: 12,
        paddingVertical: 20,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: theme.primary.main + '30',
        borderStyle: 'dashed',
    },
    certificateButtonText: {
        fontSize: 14,
        color: theme.text.primary,
        marginTop: 8,
    },
    analyzingContainer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    analyzingText: {
        fontSize: 14,
        color: theme.text.secondary,
        marginTop: 12,
    },
    certificatePreview: {
        width: '100%',
        height: 200,
        borderRadius: 12,
        marginTop: 16,
    },
    feedCard: {
        backgroundColor: theme.surface.card,
        borderRadius: 12,
        padding: 16,
    },
    feedBrand: {
        fontSize: 12,
        color: theme.text.secondary,
    },
    feedName: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.text.primary,
        marginTop: 4,
    },
    nutrientGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 16,
        gap: 12,
    },
    nutrientItem: {
        backgroundColor: theme.surface.elevated,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    nutrientLabel: {
        fontSize: 11,
        color: theme.text.secondary,
    },
    nutrientValue: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.text.primary,
    },
    analysisHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    deficiencyList: {
        backgroundColor: theme.surface.card,
        borderRadius: 12,
        padding: 12,
    },
    deficiencyItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.surface.elevated,
    },
    deficiencyInfo: {
        marginLeft: 12,
        flex: 1,
    },
    deficiencyNutrient: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.text.primary,
    },
    deficiencyDetail: {
        fontSize: 12,
        color: theme.text.secondary,
        marginTop: 2,
    },
    diseaseRisk: {
        fontSize: 12,
        color: theme.status.danger,
        marginTop: 4,
    },
    okMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.status.normal + '20',
        borderRadius: 12,
        padding: 16,
    },
    okText: {
        fontSize: 14,
        color: theme.status.normal,
        marginLeft: 8,
    },
    feedingInputContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    feedingInput: {
        flex: 1,
        backgroundColor: theme.surface.card,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: theme.text.primary,
    },
    feedingButton: {
        backgroundColor: theme.primary.main,
        borderRadius: 8,
        paddingHorizontal: 24,
        justifyContent: 'center',
    },
    feedingButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },
    ocrScanButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.primary.main,
        borderRadius: 12,
        paddingVertical: 16,
        marginTop: 16,
        gap: 8,
    },
    ocrScanButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
});
