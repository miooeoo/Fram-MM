import { Animated, Easing } from 'react-native';

/**
 * 공통 애니메이션 유틸리티
 * 물오름팜 앱 전체에서 일관된 애니메이션 경험을 제공합니다.
 * React Native 기본 Animated API를 사용합니다.
 */

// 스프링 애니메이션 설정
export const springConfig = {
    friction: 7,
    tension: 40,
    useNativeDriver: true,
};

// 터치 피드백 스케일 값
export const TOUCH_SCALE = 0.98;
export const TOUCH_DURATION = 100;

/**
 * 터치 피드백 애니메이션
 * 카드나 버튼을 터치할 때 약간 축소되는 효과
 */
export const createPressAnimation = (
    scale: Animated.Value,
    isPressed: boolean
) => {
    Animated.spring(scale, {
        toValue: isPressed ? TOUCH_SCALE : 1,
        ...springConfig,
    }).start();
};

/**
 * 펄스 애니메이션 생성
 * 경고 아이콘이나 중요한 요소에 사용
 * @returns 애니메이션 객체 (stop 가능)
 */
export const createPulseAnimation = (opacity: Animated.Value) => {
    return Animated.loop(
        Animated.sequence([
            Animated.timing(opacity, {
                toValue: 0.4,
                duration: 800,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 1,
                duration: 800,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
            }),
        ])
    );
};

/**
 * 값 변경 애니메이션 (숫자 트랜지션)
 * 메트릭 값이 변경될 때 부드럽게 전환
 */
export const createValueTransition = (
    value: Animated.Value,
    target: number
) => {
    Animated.timing(value, {
        toValue: target,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // 레이아웃 값 변경에는 false
    }).start();
};

/**
 * 바 차트 성장 애니메이션
 * 바가 아래에서 위로 자라나는 효과
 */
export const createBarGrowAnimation = (
    height: Animated.Value,
    targetHeight: number,
    delay: number = 0
) => {
    Animated.sequence([
        Animated.delay(delay),
        Animated.spring(height, {
            toValue: targetHeight,
            friction: 8,
            tension: 50,
            useNativeDriver: false, // 레이아웃 값 변경에는 false
        }),
    ]).start();
};

/**
 * 슬라이드 인 애니메이션
 * 토스트나 모달이 나타날 때 사용
 */
export const SLIDE_DURATION = 300;
export const FADE_DURATION = 200;

export const createSlideInAnimation = (
    translateY: Animated.Value,
    fromValue: number,
    toValue: number
) => {
    translateY.setValue(fromValue);
    Animated.timing(translateY, {
        toValue: toValue,
        duration: SLIDE_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
    }).start();
};

export const createFadeInAnimation = (opacity: Animated.Value) => {
    opacity.setValue(0);
    Animated.timing(opacity, {
        toValue: 1,
        duration: FADE_DURATION,
        easing: Easing.ease,
        useNativeDriver: true,
    }).start();
};
