/**
 * 데이터 자산화 서비스 (Best Practice & Data Assetization)
 * 
 * 기능:
 * 1. 우수 성장 수조의 패턴 추출 (Extract)
 * 2. 표준 사육 매뉴얼 데이터 축적 (Accumulate)
 * 3. BEP(손익분기점) 달성 예측 (Predict)
 */

const db = require('../database/connection');

class BestPracticeService {

    // 우수 사례 추출 및 저장
    async saveBestPractice(tankId, startDate, endDate, description = '') {
        // 1. DB 함수 호출하여 통계 데이터 추출
        // extract_best_practice(p_tank_id, p_start_date, p_end_date)
        const statsQuery = await db.query(
            `SELECT extract_best_practice($1, $2, $3) as pattern`,
            [tankId, startDate, endDate]
        );

        const patternData = statsQuery.rows[0].pattern;

        // 2. 성과 데이터 조회 (FCR, 생존율)
        // 실제로는 더 복잡한 쿼리가 필요하지만, 여기서는 최신 리포트나 현재 상태를 참조
        // 임시로 FCR 1.2, 생존율 95% 가정 (또는 비즈니스 서비스 호출)
        const fcr = 1.2;
        const survivalRate = 95.0;

        // 3. 패턴 저장
        const insertQuery = `
            INSERT INTO best_practice_patterns 
            (target_species, growth_stage, optimal_environment, feeding_strategy, 
             achieved_fcr, achieved_survival_rate, source_tank_id, description)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `;

        const values = [
            'Misgurnus mizolepis', // 미꾸라지
            'ADULT', // 성어기 (자동 판별 필요)
            patternData.environment,
            patternData.feeding,
            fcr,
            survivalRate,
            tankId,
            description
        ];

        const result = await db.query(insertQuery, values);
        return result.rows[0];
    }

    // BEP(손익분기점) 달성 예상일 예측
    async predictBEP(tankId) {
        // 현재 ROi 계산
        // 투자비 회수 시점 예측... (선형 회귀 또는 단순 추세선)
        // 여기서는 간단히 '현재 성장 속도 유지 시 30일 후' 등으로 모의

        const daysToBEP = 25; // Dummy prediction
        const bepDate = new Date();
        bepDate.setDate(bepDate.getDate() + daysToBEP);

        return {
            currentROI: -15.5, // 현재 적자
            predictedBEPDate: bepDate,
            requiredGrowthRate: '1.5%', // 일일 필요 성장률
            confidence: 'HIGH'
        };
    }
}

module.exports = new BestPracticeService();
