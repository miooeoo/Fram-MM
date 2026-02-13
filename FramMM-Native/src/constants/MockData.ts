/**
 * 남원 양식장 데모 시뮬레이션용 데이터
 * 
 * TODO: Phase 2 - 실제 백엔드 API 연동 시 이 파일은 제거되거나 API 응답 타입으로 대체되어야 합니다.
 */

// 남원 양식장 목표 데이터
export const NAMWON_TARGETS = {
    survivalRate: 80, // 생존율 80%
    targetWeight: 1.5, // 출하 목표 중량 (kg)
    feedConversionRatio: 1.2, // 목표 사료요구율 (FCR)
    productionCost: 12000, // 마리당 목표 원가 (원)
};

// 센서별 안전/경고/위험 범위 정의
export const SENSOR_THRESHOLDS = {
    ph: {
        min: 6.5,
        max: 8.5,
        target: 7.5,
    },
    do: { // 용존산소 (mg/L)
        min: 4.0,
        max: 10.0, // 과포화 주의
        target: 6.5,
        critical: 3.0,
    },
    temperature: {
        min: 20,
        max: 30,
        target: 25,
    },
    ammonia: {
        max: 0.02, // ppm
    },
    nitrite: {
        max: 0.2, // ppm
    }
};

export const INITIAL_DEMO_STATE = {
    tanks: [
        { id: 'tank_1', name: '1호지 (성어)', ph: 7.4, do: 6.8, temp: 24.5, nh3: 0.001, no2: 0.01, status: 'normal' },
        { id: 'tank_2', name: '2호지 (치어)', ph: 7.6, do: 7.1, temp: 25.2, nh3: 0.002, no2: 0.02, status: 'normal' },
        { id: 'tank_3', name: '3호지 (중간)', ph: 7.3, do: 6.2, temp: 24.1, nh3: 0.005, no2: 0.03, status: 'warning' }, // 초기 경고 상태
        { id: 'tank_4', name: '4호지 (격리)', ph: 7.5, do: 6.5, temp: 24.8, nh3: 0.001, no2: 0.01, status: 'normal' },
    ]
};
