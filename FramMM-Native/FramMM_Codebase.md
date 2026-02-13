# 물오름팜 Fram-MM (FramMM-Native) 코드베이스 문서

## 📅 작성일: 2026-02-02
## 📝 개요
**Fram-MM**은 물오름팜의 수조 상태를 실시간으로 모니터링하고 제어하는 스마트 양식장 관리 앱입니다. Expo와 React Native를 기반으로 하며, BFT(Biofloc Technology) 수질 분석 기능을 핵심으로 합니다.

---

## 🛠 기술 스택 (Tech Stack)
- **Framework**: React Native (Expo SDK 54)
- **Language**: TypeScript
- **Navigation**: React Navigation (Stack, Bottom Tabs)
- **Charting**: `react-native-chart-kit`
- **UI Styling**: Custom Theme System (`src/theme.ts`)

---

## 📂 프로젝트 구조 (Project Structure)

```
src/
├── components/          # 재사용 가능한 UI 컴포넌트
│   ├── bft/             # BFT 관련 특화 컴포넌트 (BFTWaterQualityCard 등)
│   └── common/          # 일반 UI 컴포넌트
├── navigation/          # 네비게이션 설정 (AppNavigator, MainTabNavigator)
├── screens/             # 주요 앱 화면
│   ├── DashboardScreen.tsx    # 메인 대시보드
│   ├── TankDetailScreen.tsx   # 수조 상세 (차트, 제어)
│   ├── FeedScanScreen.tsx     # 사료 스캔 및 일지
│   └── ...
├── services/            # API 및 비즈니스 로직
├── theme.ts             # 통합 테마 설정 (Color, Spacing)
└── utils/               # 유틸리티 함수
```

---

## 🌟 주요 기능 및 구현 사항

### 1. 수조 상세 화면 (`TankDetailScreen.tsx`)
- **기능**: 개별 수조의 수온, DO(용존산소), pH 등 센서 데이터 시각화 및 장치 제어.
- **차트**: `react-native-chart-kit`의 `LineChart` 사용.
    - **수온**: 15~30°C 고정 스케일, 지수함수적 변화 패턴 적용.
    - **DO**: 0~10mg/L 고정 스케일, 직관적인 변화 확인 가능.
- **제어 패널**: 액산, 에어레이터, 히터, 조명 제어 (On/Off 토글 및 아이콘 인터랙션).
- **데이터 분기**:
    - **수조 1**: 정상 (안정적 그래프)
    - **수조 2**: 주의 (아질산 상승)
    - **수조 3**: 위험 (수온/DO 급락 - 지수함수 패턴)

### 2. BFT 수질 분석 카드 (`BFTWaterQualityCard.tsx`)
- **기능**: 암모니아 유해성 비율, 아질산 농도 등을 분석하여 안전/주의/위험 상태를 직관적인 카드로 표시.
- **특징**: `theme.surface.lighter` 등을 사용하여 일관된 디자인 적용.

### 3. 테마 시스템 (`src/theme.ts`)
- 앱 전체의 색상과 스타일을 중앙에서 관리합니다.
- **주요 색상**:
    - `colors.primary`: #3B82F6 (Blue)
    - `colors.status.normal`: #22C55E (Green) - *기존 `success` 대체*
    - `colors.status.warning`: #FBBF24 (Amber)
    - `colors.status.critical`: #EF4444 (Red)
    - `colors.surface`: `dark`, `card`, `lighter` 계층 구조

---

## ⚠️ 트러블슈팅 및 주의사항 (Troubleshooting)

### 1. 차트 라이브러리 충돌 해결
- **문제**: Victory Native 등 복잡한 라이브러리 사용 시 iOS 빌드 충돌 발생.
- **해결**: 가볍고 호환성이 좋은 `react-native-chart-kit`으로 전환하여 안정성 확보.

### 2. 테마 속성 참조 에러
- **문제**: 코드에서 `colors.success`, `theme.surface.elevated` 등 `theme.ts`에 정의되지 않은 속성을 참조하여 런타임 에러 발생.
- **해결**: 
    - `colors.success` → **`colors.status.normal`** 로 통일.
    - `surface.elevated` → **`surface.lighter`** 로 대체.
    - 향후 개발 시 반드시 `src/theme.ts` 정의를 확인하고 사용할 것.

### 3. SVG 차트 렌더링
- `react-native-svg` 의존성이 필수입니다. 차트 렌더링 문제 발생 시 해당 라이브러리 링크 상태를 확인하세요.

---

## 🚀 향후 개발 계획 (To-Do)
- [ ] **CCTV 모니터링**: 실시간 영상 스트리밍 연동.
- [ ] **성장 일지 고도화**: FeedScan 데이터와 연동된 성장 그래프 구현.
- [ ] **실데이터 연동**: Mock Data를 실제 IoT 센서 API로 대체.
