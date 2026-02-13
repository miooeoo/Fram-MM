/**
 * 질병 신고 화면
 * 
 * 기능:
 * - 증상 선택 (척추만곡, 백내장, 검은꼬리 등)
 * - 심각도 선택
 * - 사진 첨부
 * - AI 원인 분석 요청
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme';

// 기존 코드와의 호환성을 위한 테마 매핑
const theme = {
    primary: { main: colors.primary, dark: '#2563EB' },
    text: { primary: colors.text.main, secondary: colors.text.muted, tertiary: colors.gray[500] },
    status: colors.status,
    surface: { background: colors.surface.dark, card: colors.surface.card, elevated: colors.surface.lighter }
};
import api from '../services/api';

// 질병 유형 정의
const DISEASE_TYPES = [
    { id: 'LORDOSIS', name: '척추만곡증', icon: 'spine', description: '척추가 휘어짐' },
    { id: 'CATARACT', name: '백내장', icon: 'eye-off', description: '눈이 흐려짐' },
    { id: 'BLACK_TAIL', name: '검은꼬리', icon: 'fish', description: '꼬리가 검게 변색' },
    { id: 'FIN_ROT', name: '지느러미 부식', icon: 'waves', description: '지느러미 손상' },
    { id: 'HEMORRHAGE', name: '출혈', icon: 'water', description: '출혈 증상' },
    { id: 'SKIN_ULCER', name: '피부 궤양', icon: 'bandage', description: '피부 손상' },
    { id: 'OTHER', name: '기타', icon: 'help-circle', description: '기타 증상' },
];

const SEVERITY_OPTIONS = [
    { id: 'mild', name: '경미', color: theme.status.normal },
    { id: 'moderate', name: '중간', color: theme.status.warning },
    { id: 'severe', name: '심각', color: theme.status.critical },
];

interface DiseaseReportScreenProps {
    route: { params: { tankId: string; tankName: string } };
    navigation: any;
}

export default function DiseaseReportScreen({ route, navigation }: DiseaseReportScreenProps) {
    const { tankId, tankName } = route.params;

    const [selectedDisease, setSelectedDisease] = useState<string | null>(null);
    const [severity, setSeverity] = useState('moderate');
    const [affectedCount, setAffectedCount] = useState('');
    const [notes, setNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [analysisResult, setAnalysisResult] = useState<any>(null);

    const [analysisStep, setAnalysisStep] = useState('');

    const handleSubmit = async () => {
        if (!selectedDisease) {
            Alert.alert('알림', '질병 유형을 선택해주세요');
            return;
        }

        setIsSubmitting(true);
        setAnalysisStep('🔍 증상 데이터베이스 검색 중...');

        // [DEMO MODE] 단계별 분석 연출
        setTimeout(() => setAnalysisStep('📡 사료 급이 이력(Feed Logs) 역추적 중...'), 800);
        setTimeout(() => setAnalysisStep('🧬 아미노산(Tryptophan/Histidine) 함량 대조 중...'), 1600);

        setTimeout(() => {
            let mockAnalysis: any = {
                disease_type: selectedDisease,
                primary_suspected_cause: '원인 분석 불가 (데이터 부족)',
                recommendations: ['수의사 상담 권장', '격리 조치'],
            };

            // 데모 시나리오: 척추만곡증 -> 사료 영양 결핍 (트립토판) 역추적
            if (selectedDisease === 'LORDOSIS') {
                mockAnalysis = {
                    disease_type: 'LORDOSIS',
                    primary_suspected_cause: '사료 내 필수 아미노산(Tryptophan) 결핍 추정',
                    suspected_cause: '사료 Lot #2401-A 성분 분석 결과, 트립토판 함량 0.2% (기준치 0.3% 미만)',
                    recommendations: [
                        '현재 급이 중인 사료(Feed-A) 중단 권고',
                        '고단백 보충 사료 교체',
                        '수조 내 30일간 급이 이력 역추적 완료'
                    ],
                    feed_analysis: {
                        tryptophan_status: '결핍 (0.2% / 기준 0.3%)',
                        lot_number: '#2401-A'
                    }
                };
            }
            // 데모 시나리오: 백내장 -> 히스티딘 결핍
            else if (selectedDisease === 'CATARACT') {
                mockAnalysis = {
                    disease_type: 'CATARACT',
                    primary_suspected_cause: '사료 내 히스티딘(Histidine) 불균형',
                    recommendations: [
                        'pH 수치 급변 이력 확인됨 (어제 14:00)',
                        '비타민 복합제 투여 권장',
                    ],
                    feed_analysis: {
                        tryptophan_status: '정상',
                        histidine_status: '주의 (0.5% / 기준 0.6%)'
                    }
                };
            }
            // 데모 시나리오: 검은꼬리 -> 스트레스/냉수병
            else if (selectedDisease === 'BLACK_TAIL') {
                mockAnalysis = {
                    disease_type: 'BLACK_TAIL',
                    primary_suspected_cause: '저수온 스트레스 (최근 24시간 내 18°C 도달)',
                    recommendations: [
                        '수온 24°C까지 단계적 상승 요망',
                        '소금욕 0.5% 실시'
                    ],
                };
            }

            setAnalysisResult(mockAnalysis);
            setIsSubmitting(false);

            Alert.alert(
                'AI 역추적 완료',
                '증상과 사료 데이터베이스 대조를 완료했습니다.',
                [{ text: '리포트 확인', style: 'default' }]
            );
        }, 2000); // 2초 로딩 연출
    };

    return (
        <ScrollView style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={theme.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>질병 신고</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.tankInfo}>
                <MaterialCommunityIcons name="fish" size={20} color={theme.primary.main} />
                <Text style={styles.tankName}>{tankName}</Text>
            </View>

            {/* 질병 유형 선택 */}
            <Text style={styles.sectionTitle}>증상 선택</Text>
            <View style={styles.diseaseGrid}>
                {DISEASE_TYPES.map((disease) => (
                    <TouchableOpacity
                        key={disease.id}
                        style={[
                            styles.diseaseCard,
                            selectedDisease === disease.id && styles.diseaseCardSelected,
                        ]}
                        onPress={() => setSelectedDisease(disease.id)}
                    >
                        <MaterialCommunityIcons
                            name={disease.icon as any}
                            size={28}
                            color={selectedDisease === disease.id ? '#fff' : theme.primary.main}
                        />
                        <Text style={[
                            styles.diseaseName,
                            selectedDisease === disease.id && styles.diseaseNameSelected,
                        ]}>
                            {disease.name}
                        </Text>
                        <Text style={[
                            styles.diseaseDesc,
                            selectedDisease === disease.id && styles.diseaseDescSelected,
                        ]}>
                            {disease.description}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* 심각도 선택 */}
            <Text style={styles.sectionTitle}>심각도</Text>
            <View style={styles.severityContainer}>
                {SEVERITY_OPTIONS.map((option) => (
                    <TouchableOpacity
                        key={option.id}
                        style={[
                            styles.severityButton,
                            severity === option.id && { backgroundColor: option.color },
                        ]}
                        onPress={() => setSeverity(option.id)}
                    >
                        <Text style={[
                            styles.severityText,
                            severity === option.id && styles.severityTextSelected,
                        ]}>
                            {option.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* 발병 개체 수 */}
            <Text style={styles.sectionTitle}>발병 개체 수 (선택)</Text>
            <TextInput
                style={styles.input}
                placeholder="예: 10"
                keyboardType="number-pad"
                value={affectedCount}
                onChangeText={setAffectedCount}
                placeholderTextColor={theme.text.tertiary}
            />

            {/* 추가 메모 */}
            <Text style={styles.sectionTitle}>추가 관찰 사항 (선택)</Text>
            <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="증상에 대한 추가 정보를 입력해주세요"
                multiline
                numberOfLines={4}
                value={notes}
                onChangeText={setNotes}
                placeholderTextColor={theme.text.tertiary}
            />

            {/* 제출 버튼 */}
            <TouchableOpacity
                style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={isSubmitting}
            >
                {isSubmitting ? (
                    <View style={{ alignItems: 'center' }}>
                        <ActivityIndicator color="#fff" />
                        <Text style={{ color: '#fff', marginTop: 10, fontSize: 12 }}>{analysisStep}</Text>
                    </View>
                ) : (
                    <>
                        <MaterialCommunityIcons name="check-circle" size={20} color="#fff" />
                        <Text style={styles.submitButtonText}>AI 분석 요청</Text>
                    </>
                )}
            </TouchableOpacity>

            {/* 분석 결과 */}
            {analysisResult && (
                <View style={styles.resultContainer}>
                    <View style={styles.resultHeader}>
                        <MaterialCommunityIcons name="robot" size={24} color={theme.primary.main} />
                        <Text style={styles.resultTitle}>AI 분석 결과</Text>
                    </View>

                    <View style={styles.resultCard}>
                        <Text style={styles.resultLabel}>추정 원인</Text>
                        <Text style={styles.resultValue}>
                            {analysisResult.primary_suspected_cause || analysisResult.suspected_cause || '분석 중...'}
                        </Text>
                    </View>

                    {analysisResult.recommendations && (
                        <View style={styles.resultCard}>
                            <Text style={styles.resultLabel}>권장 조치</Text>
                            {analysisResult.recommendations.map((rec: string, idx: number) => (
                                <View key={idx} style={styles.recommendationItem}>
                                    <MaterialCommunityIcons
                                        name="check"
                                        size={16}
                                        color={theme.status.normal}
                                    />
                                    <Text style={styles.recommendationText}>{rec}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {analysisResult.feed_analysis && (
                        <View style={styles.resultCard}>
                            <Text style={styles.resultLabel}>사료 영양 분석</Text>
                            <Text style={styles.nutrientStatus}>
                                트립토판: {analysisResult.feed_analysis.tryptophan_status || 'N/A'}
                            </Text>
                        </View>
                    )}
                </View>
            )}

            <View style={{ height: 40 }} />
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
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.text.primary,
        marginTop: 20,
        marginBottom: 12,
        marginHorizontal: 16,
    },
    diseaseGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 12,
    },
    diseaseCard: {
        width: '30%',
        margin: '1.5%',
        backgroundColor: theme.surface.card,
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    diseaseCardSelected: {
        backgroundColor: theme.primary.main,
        borderColor: theme.primary.dark,
    },
    diseaseName: {
        fontSize: 13,
        fontWeight: '600',
        color: theme.text.primary,
        marginTop: 8,
        textAlign: 'center',
    },
    diseaseNameSelected: {
        color: '#fff',
    },
    diseaseDesc: {
        fontSize: 10,
        color: theme.text.secondary,
        marginTop: 2,
        textAlign: 'center',
    },
    diseaseDescSelected: {
        color: 'rgba(255,255,255,0.8)',
    },
    severityContainer: {
        flexDirection: 'row',
        marginHorizontal: 16,
        gap: 12,
    },
    severityButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        backgroundColor: theme.surface.card,
        alignItems: 'center',
    },
    severityText: {
        fontSize: 14,
        fontWeight: '500',
        color: theme.text.primary,
    },
    severityTextSelected: {
        color: '#fff',
    },
    input: {
        backgroundColor: theme.surface.card,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginHorizontal: 16,
        fontSize: 16,
        color: theme.text.primary,
    },
    textArea: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.primary.main,
        marginHorizontal: 16,
        marginTop: 24,
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    resultContainer: {
        marginHorizontal: 16,
        marginTop: 24,
        backgroundColor: theme.surface.card,
        borderRadius: 16,
        padding: 16,
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    resultTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.text.primary,
        marginLeft: 8,
    },
    resultCard: {
        backgroundColor: theme.surface.elevated,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
    },
    resultLabel: {
        fontSize: 12,
        color: theme.text.secondary,
        marginBottom: 4,
    },
    resultValue: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.text.primary,
    },
    recommendationItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 8,
    },
    recommendationText: {
        fontSize: 14,
        color: theme.text.primary,
        marginLeft: 8,
        flex: 1,
    },
    nutrientStatus: {
        fontSize: 14,
        color: theme.text.primary,
    },
});
