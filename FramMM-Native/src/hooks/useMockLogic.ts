import { useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_DEMO_STATE, SENSOR_THRESHOLDS } from '../constants/MockData';

// 헬퍼 함수: 범위 내 랜덤 값 생성
const getRandomVariation = (current: number, min: number, max: number, volatility: number = 0.1) => {
    const change = (Math.random() - 0.5) * volatility;
    let newValue = current + change;
    // 범위 제한
    if (newValue < min) newValue = min;
    if (newValue > max) newValue = max;
    return parseFloat(newValue.toFixed(2));
};

export const useMockLogic = () => {
    const [tanks, setTanks] = useState(INITIAL_DEMO_STATE.tanks);
    const [isEmergency, setIsEmergency] = useState(false);
    const [emergencyType, setEmergencyType] = useState<'none' | 'ph_crash' | 'do_drop'>('none');
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // 시뮬레이션 단계 (Tick) - 1초마다 실행
    const tick = useCallback(() => {
        setTanks(prevTanks => prevTanks.map(tank => {
            let newPh = tank.ph;
            let newDo = tank.do;
            let newTemp = tank.temp;
            let status = tank.status;

            // 긴급 상황 시뮬레이션 로직
            if (isEmergency) {
                if (emergencyType === 'ph_crash') {
                    // pH 급락 시뮬레이션
                    newPh = Math.max(newPh - 0.2, 4.0); // 4.0까지 급격히 떨어짐
                    if (newPh < 6.0) status = 'critical';
                    else if (newPh < 6.5) status = 'warning';
                } else if (emergencyType === 'do_drop') {
                    // 용존산소 고갈 시뮬레이션
                    newDo = Math.max(newDo - 0.3, 1.0); // 1.0까지 급격히 떨어짐
                    if (newDo < 3.0) status = 'critical';
                    else if (newDo < 4.0) status = 'warning';
                }
            } else {
                // 정상 변동 (Natural Fluctuation)
                newPh = getRandomVariation(tank.ph, 6.8, 8.2, 0.05);
                newDo = getRandomVariation(tank.do, 5.5, 7.5, 0.1);
                newTemp = getRandomVariation(tank.temp, 23, 27, 0.05);

                // 상태 자동 복구
                if (tank.status === 'critical' && newPh > 6.5 && newDo > 4.0) {
                    status = 'warning';
                } else if (tank.status === 'warning' && newPh > 6.8 && newDo > 5.0) {
                    status = 'normal';
                }
            }

            return {
                ...tank,
                ph: newPh,
                do: newDo,
                temp: newTemp,
                status: status
            };
        }));
    }, [isEmergency, emergencyType]);

    // 시뮬레이션 시작/정지
    useEffect(() => {
        intervalRef.current = setInterval(tick, 1000); // 1초 주기로 업데이트
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [tick]);

    // 외부 제어 함수들
    const triggerEmergencyC = (type: 'ph_crash' | 'do_drop') => {
        setIsEmergency(true);
        setEmergencyType(type);
    };

    const resolveEmergency = () => {
        setIsEmergency(false);
        setEmergencyType('none');
        // 즉시 정상 범위 근처로 복구 (약간의 회복 시간 시뮬레이션 가능)
        setTanks(prev => prev.map(t => ({
            ...t,
            ph: 7.2,
            do: 6.5,
            status: 'normal'
        })));
    };

    return {
        tanks,
        isEmergency,
        emergencyType,
        triggerEmergency: triggerEmergencyC,
        resolveEmergency
    };
};
