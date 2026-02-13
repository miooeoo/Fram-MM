/**
 * BFT (바이오플록) 양식 수질 관리 서비스
 * 
 * BFT 특화 기능:
 * - 플록(Floc) 밀도 관리
 * - C:N 비율 자동 조절
 * - 질소 사이클 모니터링 (암모니아 → 아질산 → 질산)
 * - pH-암모니아 동적 독성 제어
 * - 아질산-염도 길항작용 관리
 */

const db = require('../database/connection');
const mqttService = require('./mqttService');
const alertService = require('./alertService');
const websocketService = require('./websocketService');

// ============================================
// BFT 수질 기준값
// ============================================

const BFT_PARAMETERS = {
    // 미꾸리 최적 수질 조건
    temperature: { min: 20, max: 28, optimal: 24 },
    oxygen: { min: 4.0, warning: 5.0, optimal: 6.5 },
    ph: { min: 7.0, max: 8.5, optimal: 7.5 },

    // BFT 특화 파라미터
    ammonia_tan: { warning: 1.0, critical: 2.0 },  // Total Ammonia Nitrogen (mg/L)
    nh3_toxic: { critical: 0.02 },  // 비이온화 암모니아 독성 한계 (mg/L)
    nitrite: { warning: 0.5, critical: 1.0 },  // mg/L
    nitrate: { max: 100 },  // mg/L - BFT는 높은 질산 허용

    // 플록 관리
    floc_density: { min: 300, max: 800, optimal: 500 },  // mg/L (TSS)
    cn_ratio: { min: 12, max: 20, optimal: 15 },  // 탄소:질소 비율

    // 염도 (담수 미꾸리)
    salinity: { min: 0, max: 5, therapeutic: 3 }  // ppt - 치료용 염분
};

// ============================================
// 동적 독성 제어 알고리즘
// ============================================

/**
 * pH-암모니아 연동 동적 임계값 계산
 * pH가 1.0 상승할 때마다 암모니아 독성 10배 증가
 */
function calculateDynamicAmmoniaThreshold(ph, temperature) {
    // pKa 계산 (온도 보정)
    // BFT 특화 계산 로직 (정밀 제어 엔진)
    // pKa = 0.09018 + (2729.92 / (T + 273.15))
    const kelvin = temperature + 273.15;
    const pKa = 0.09018 + (2729.92 / kelvin);
    const nh3Fraction = 1 / (1 + Math.pow(10, pKa - ph));
    return nh3Fraction;
}

/**
 * pH-암모니아 연동 동적 독성 계산 (Dynamic Control Engine)
 * 
 * pH가 1.0 상승하면 암모니아 독성은 약 10배 증가합니다.
 * 이를 반영하여 "pH가 높을수록 더 엄격한 경고 기준"을 적용합니다.
 * 
 * @param {number} ph - 현재 pH 농도
 * @param {number} temperature - 수온 (°C)
 * @param {number} totalAmmonia - 총 암모니아성 질소 (TAN, mg/L)
 * @returns {object} 독성 분석 결과 및 조치 사항
 */
function calculateAmmoniaToxicity(ph, temperature, totalAmmonia) {
    // 1. Emerson et al. (1975) 공식 기반 비이온화 암모니아(NH3) 분율 계산
    const nh3Fraction = calculateDynamicAmmoniaThreshold(ph, temperature);

    // 2. 현재 독성 암모니아(NH3) 농도
    const currentNH3 = totalAmmonia * nh3Fraction;

    // 3. 임계값 설정 (미꾸라지 기준)
    const CRITICAL_NH3_LIMIT = 0.05; // 위험
    const WARNING_NH3_LIMIT = 0.02;  // 주의

    // 4. 동적 TAN 임계값 역산
    const dynamicTanLimit = CRITICAL_NH3_LIMIT / nh3Fraction;

    let status = 'NORMAL';
    let message = '정상 범위입니다.';
    let action = 'NONE';

    if (currentNH3 >= CRITICAL_NH3_LIMIT) {
        status = 'CRITICAL';
        message = `🚨 [위험] 치명적 암모니아 독성! (NH3: ${currentNH3.toFixed(3)}mg/L)`;
        action = 'WATER_CHANGE_AND_CARBON';
    } else if (currentNH3 >= WARNING_NH3_LIMIT) {
        status = 'WARNING';
        message = `⚠️ [주의] 암모니아 독성 증가 중 (NH3: ${currentNH3.toFixed(3)}mg/L)`;
        action = 'ADD_CARBON_SOURCE';
    }

    return {
        ph,
        temperature,
        totalAmmonia,
        nh3Fraction: nh3Fraction.toFixed(4),
        currentNH3: currentNH3.toFixed(4),
        dynamicTanLimit: dynamicTanLimit.toFixed(2),
        status,
        message,
        action
    };
}


/**
 * 아질산-염도 길항 작용 분석 및 소금 투입량 계산
 * 
 * 염소 이온(Cl-)이 아질산 이온(NO2-)의 아가미 흡수를 경쟁적으로 억제합니다.
 * 권장 비율 Cl:NO2 = 6:1 이상 유지
 * 
 * @param {number} nitrite_mgL - 아질산 농도
 * @param {number} salinity_ppt - 현재 염도 (퍼밀)
 * @param {number} tankWaterVolumeTons - 수조 물량 (톤, 기본값 10톤)
 * @returns {object} 보호 수준 및 소금 투입 권고량
 */
function calculateNitriteProtection(nitrite_mgL, salinity_ppt, tankWaterVolumeTons = 10) {
    // 염도(ppt) -> 염소 이온(mg/L) 변환 (해수의 염소 이온 비율 약 19,000mg/L at 35ppt)
    // 1 ppt = 1000 mg/L, 염소 이온은 염분의 약 55~60% 차지 (NaCl 기준 Cl은 60.6%)
    // 여기서는 안전하게 1ppt당 약 600mg/L Cl- 로 가정
    const chloride_mgL = salinity_ppt * 600;

    // 현재 비율
    const ratio = nitrite_mgL > 0 ? chloride_mgL / nitrite_mgL : 999;
    const TARGET_RATIO = 10; // 안전하게 10:1 목표 (최소 6:1)

    let protectionLevel = ratio / TARGET_RATIO;
    if (protectionLevel > 1) protectionLevel = 1;

    let status = 'PROTECTED';
    let requiredSaltKg = 0;
    let message = '아질산 독성으로부터 보호되고 있습니다.';

    if (nitrite_mgL > 0.5) { // 아질산이 감지될 때만 계산
        if (ratio < 6) {
            status = 'CRITICAL';

            // 목표 염소 농도
            const targetChloride = nitrite_mgL * TARGET_RATIO;
            const diffChloride = targetChloride - chloride_mgL;

            // 필요한 염도 증가분 (ppt) = 부족한 Cl(mg/L) / 600
            const requiredSalinityInc = diffChloride / 600;

            // 소금 투입량 (kg) = 증가분(ppt=kg/ton) * 물량(ton)
            // 1 ppt = 1 kg/m3 (톤)
            requiredSaltKg = requiredSalinityInc * tankWaterVolumeTons;

            message = `🚨 [위험] 메타헤모글로빈증 위험! 소금 ${requiredSaltKg.toFixed(1)}kg 즉시 투입 필요`;
        } else if (ratio < TARGET_RATIO) {
            status = 'WARNING';
            message = '⚠️ 보호 비율 감소. 소금 투입을 고려하세요.';
        }
    }

    return {
        nitrite: nitrite_mgL,
        salinity: salinity_ppt,
        chloride: chloride_mgL,
        ratio: ratio.toFixed(1),
        protectionLevel, // 0~1 (1=완전보호)
        status,
        requiredSaltKg: parseFloat(requiredSaltKg.toFixed(1)),
        message
    };
}

/**
 * 질소 사이클 분석
 */
function analyzeNitrogenCycle(ammonia, nitrite, nitrate) {
    if (ammonia < 0.5 && nitrite < 0.3 && nitrate > 20) {
        return { status: 'MATURE', message: '✅ 질화 박테리아 활성화 - 정상 BFT 상태', nitrificationRate: 'HIGH' };
    } else if (ammonia > 1.0 && nitrite < 0.5) {
        return { status: 'AMMONIA_BUILDUP', message: '⚠️ Nitrosomonas 활성 부족 - 1차 질화 지연. 당밀 투입 권장.', nitrificationRate: 'LOW' };
    } else if (nitrite > 0.5 && nitrate < 10) {
        return { status: 'NITRITE_BUILDUP', message: '⚠️ Nitrobacter 활성 부족 - 2차 질화 지연. 소금 투입 준비.', nitrificationRate: 'MEDIUM' };
    } else if (ammonia < 0.1 && nitrite < 0.1 && nitrate < 5) {
        return { status: 'STARTUP', message: '🌱 물잡이 초기 단계 - 먹이 공급 조절 필요', nitrificationRate: 'NONE' };
    } else {
        return { status: 'UNSTABLE', message: '⚠️ 질소 사이클 불안정 - 수질 모니터링 강화', nitrificationRate: 'VARIABLE' };
    }
}

/**
 * BFT 수질 종합 분석 (메인 함수)
 */
async function analyzeBFTWaterQuality(tankId, sensorData) {
    const { temperature, oxygen, ph, ammonia_mgL, nitrite_mgL, nitrate_mgL, salinity_ppt } = sensorData;

    // TODO: DB에서 수조 물량(capacity_liters) 조회 필요. 현재는 기본값 10톤 적용.
    const TANK_VOLUME_TONS = 10;

    const analysis = {
        tankId,
        timestamp: new Date(),
        parameters: {},
        alerts: [],
        actions: []
    };

    // 1. pH-암모니아 동적 독성 제어
    if (ammonia_mgL !== undefined && ph !== undefined) {
        const ammoniaAnalysis = calculateAmmoniaToxicity(ph, temperature || 25, ammonia_mgL);
        analysis.parameters.ammonia = ammoniaAnalysis;

        if (ammoniaAnalysis.status === 'CRITICAL') {
            analysis.alerts.push({
                type: 'AMMONIA_TOXIC',
                severity: 'critical',
                value: ammonia_mgL,
                device: 'water_pump',
                action: 'on',
                source: 'bft_auto',
                duration: 30 * 60 * 1000  // 30분 환수
            });
        } else if (ammonia_mgL > ammoniaAnalysis.warningLevel) {
            analysis.alerts.push({
                type: 'AMMONIA_HIGH',
                severity: 'warning',
                value: ammonia_mgL
            });
        }
    }

    // 3. 아질산-염도 길항작용 분석
    if (nitrite_mgL !== undefined) {
        const nitriteAnalysis = calculateNitriteProtection(nitrite_mgL, salinity_ppt || 0);
        analysis.parameters.nitrite = nitriteAnalysis;

        if (nitriteAnalysis.action.urgency === 'CRITICAL') {
            analysis.alerts.push({
                type: 'NITRITE_TOXIC',
                severity: 'critical',
                value: nitrite_mgL,
                message: nitriteAnalysis.message
            });

            // 소금 투입 알림 (자동화 어려움 → 작업자 알림)
            analysis.actions.push({
                type: 'NOTIFY_OPERATOR',
                message: nitriteAnalysis.message,
                targetSalinity: nitriteAnalysis.targetSalinity
            });
        }
    }

    // 4. C:N 비율 추정 (탁도 기반)
    if (turbidity_ntu !== undefined) {
        // 대략적인 플록 밀도 추정 (NTU → mg/L TSS)
        const estimatedFlocDensity = turbidity_ntu * 1.5;  // 경험적 계수
        analysis.parameters.flocDensity = {
            estimated: estimatedFlocDensity,
            status: estimatedFlocDensity < BFT_PARAMETERS.floc_density.min
                ? 'LOW'
                : estimatedFlocDensity > BFT_PARAMETERS.floc_density.max
                    ? 'HIGH'
                    : 'OPTIMAL'
        };

        if (estimatedFlocDensity < BFT_PARAMETERS.floc_density.min) {
            analysis.alerts.push({
                type: 'LOW_FLOC',
                severity: 'warning',
                message: '플록 밀도 부족 - 탄소원(당밀 등) 투입 권장'
            });
        }
    }

    // 5. 질소 사이클 상태 분석
    if (ammonia_mgL !== undefined && nitrite_mgL !== undefined && nitrate_mgL !== undefined) {
        const nitrogenCycle = analyzeNitrogenCycle(ammonia_mgL, nitrite_mgL, nitrate_mgL);
        analysis.parameters.nitrogenCycle = nitrogenCycle;
    }

    // 6. 조치 실행
    for (const action of analysis.actions) {
        if (action.device) {
            await mqttService.sendDeviceCommand(tankId, action.device, action.action === 'on', action.source);
        }
        if (action.type === 'NOTIFY_OPERATOR') {
            await alertService.createAlert(tankId, 'NITRITE_SALT_NEEDED', 'critical',
                nitrite_mgL, BFT_PARAMETERS.nitrite.critical, action.message);
        }
    }

    // 7. 경보 생성
    for (const alert of analysis.alerts) {
        if (alert.severity === 'critical') {
            await alertService.createAlert(tankId, alert.type, alert.severity,
                alert.value, null, alert.message);
        }
    }

    // 8. 실시간 브로드캐스트
    websocketService.broadcast(`bft:${tankId}`, {
        type: 'bft_analysis',
        data: analysis
    });

    return analysis;
}

/**
 * 질소 사이클 상태 분석
 */
function analyzeNitrogenCycle(ammonia, nitrite, nitrate) {
    // 정상 BFT: 낮은 암모니아, 낮은 아질산, 높은 질산
    if (ammonia < 0.5 && nitrite < 0.3 && nitrate > 20) {
        return {
            status: 'MATURE',
            message: '✅ 질화 박테리아 활성화 - 정상 BFT 상태',
            nitrificationRate: 'HIGH'
        };
    }

    // 암모니아 축적 (1차 질화 부족)
    if (ammonia > 1.0 && nitrite < 0.5) {
        return {
            status: 'AMMONIA_BUILDUP',
            message: '⚠️ Nitrosomonas 활성 부족 - 1차 질화 지연',
            nitrificationRate: 'LOW',
            recommendation: '에어레이션 강화, pH 7.5~8.0 유지'
        };
    }

    // 아질산 축적 (2차 질화 부족)
    if (nitrite > 0.5 && nitrate < 10) {
        return {
            status: 'NITRITE_BUILDUP',
            message: '⚠️ Nitrobacter 활성 부족 - 2차 질화 지연',
            nitrificationRate: 'PARTIAL',
            recommendation: '염분 투입으로 아질산 독성 완화, 환수 검토'
        };
    }

    // 초기 단계 (모든 값 낮음)
    if (ammonia < 0.5 && nitrite < 0.3 && nitrate < 10) {
        return {
            status: 'STARTUP',
            message: '🔄 BFT 초기 단계 - 질화 박테리아 배양 중',
            nitrificationRate: 'DEVELOPING'
        };
    }

    return {
        status: 'UNSTABLE',
        message: '⚡ 질소 사이클 불안정 - 수질 변동 주의',
        nitrificationRate: 'VARIABLE'
    };
}

// ============================================
// DO 예측 제어
// ============================================

/**
 * DO 하강 기울기 기반 선제 제어
 */
async function runPredictiveDOControl(tankId) {
    try {
        const result = await db.query('SELECT * FROM check_do_trend($1)', [tankId]);

        if (result.rows.length === 0) return null;

        const { current_do, slope_per_minute, predicted_critical_minutes, action_required, action_type } = result.rows[0];

        console.log(`[DO 예측] ${tankId}: ${current_do}mg/L, 기울기 ${slope_per_minute}/min, 액션: ${action_type}`);

        if (action_required) {
            if (action_type === 'EMERGENCY') {
                // 산소 공급기 + 에어레이터 동시 가동
                await mqttService.sendDeviceCommand(tankId, 'oxygen_pump', true, 'predictive');
                await mqttService.sendDeviceCommand(tankId, 'aerator', true, 'predictive');
                await alertService.createAlert(tankId, 'DO_RAPID_DECLINE', 'critical',
                    current_do, 4.0, `DO 급락 감지! ${predicted_critical_minutes}분 후 위험 예상`);
            } else if (action_type === 'PREVENTIVE') {
                // 산소 공급기만 선제 가동
                await mqttService.sendDeviceCommand(tankId, 'oxygen_pump', true, 'predictive');
                await alertService.createAlert(tankId, 'DO_DECLINING', 'warning',
                    current_do, 5.0, 'DO 하강 추세 - 선제 산소 공급 가동');
            }
        }

        return { current_do, slope_per_minute, action_type, action_required };

    } catch (error) {
        console.error(`[DO 예측] 오류:`, error);
        return null;
    }
}

// ============================================
// 주기적 실행
// ============================================

let bftControlInterval = null;

function startBFTControl(intervalMs = 5 * 60 * 1000) {  // 5분 간격
    console.log('🌊 BFT 수질 제어 서비스 시작...');

    bftControlInterval = setInterval(async () => {
        try {
            const tanks = await db.query('SELECT id FROM tanks');

            for (const tank of tanks.rows) {
                // DO 예측 제어
                await runPredictiveDOControl(tank.id);
            }
        } catch (error) {
            console.error('[BFT 제어] 주기 실행 오류:', error);
        }
    }, intervalMs);
}

function stopBFTControl() {
    if (bftControlInterval) {
        clearInterval(bftControlInterval);
        bftControlInterval = null;
        console.log('🛑 BFT 수질 제어 서비스 중지');
    }
}

module.exports = {
    BFT_PARAMETERS,
    calculateDynamicAmmoniaThreshold,
    calculateNitriteProtection,
    analyzeBFTWaterQuality,
    analyzeNitrogenCycle,
    runPredictiveDOControl,
    startBFTControl,
    stopBFTControl
};
