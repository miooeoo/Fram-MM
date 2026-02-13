/**
 * 경영 관리 서비스 (Business Intelligence)
 * 
 * 기능:
 * 1. 실시간 ROI 분석 (매출 - 비용)
 * 2. 월간/주간 경영 리포트 생성
 * 3. 경영 평가 등급 산정
 */

const db = require('../database/connection');

class BusinessService {
    // 경영 설정 조회
    async getConfig() {
        const result = await db.query('SELECT * FROM business_config');
        const config = {};
        result.rows.forEach(row => {
            config[row.key] = parseFloat(row.value);
        });
        return config;
    }

    // 설정 업데이트
    async updateConfig(key, value) {
        await db.query(
            'UPDATE business_config SET value = $1, updated_at = NOW() WHERE key = $2',
            [value, key]
        );
        return { key, value };
    }

    // 실시간 ROI 및 경영 지표 계산
    async calculateROI(tankId) {
        // 1. 설정값 가져오기
        const config = await this.getConfig();
        const FEED_PRICE = config.FEED_PRICE_KG || 1800;
        const ELEC_PRICE = config.ELEC_PRICE_KWH || 120;
        const FISH_PRICE = config.FISH_PRICE_KG || 13000;
        const FRY_PRICE = config.FRY_PRICE_PER || 30;

        // 2. 수조 데이터 조회
        const tankRes = await db.query('SELECT * FROM tanks WHERE id = $1', [tankId]);
        const tank = tankRes.rows[0];

        // 3. 누적 사료량 조회
        const feedRes = await db.query(
            'SELECT SUM(amount_kg) as total_feed FROM feeding_logs WHERE tank_id = $1',
            [tankId]
        );
        const totalFeedKg = parseFloat(feedRes.rows[0].total_feed || 0);

        // 4. 전기 사용량 추정 (일수 * 24h * 1.5kW 가정 - 실제 데이터 있으면 교체)
        const daysSinceStocking = (new Date() - new Date(tank.stocking_date)) / (1000 * 60 * 60 * 24);
        const estimatedKwh = daysSinceStocking * 24 * 1.5;

        // 5. 비용 계산
        const costFry = tank.fish_count * FRY_PRICE;
        const costFeed = totalFeedKg * FEED_PRICE;
        const costElec = estimatedKwh * ELEC_PRICE;
        const totalCost = costFry + costFeed + costElec;

        // 6. 매출 계산 (현재 총중량 추정)
        // 현재 평균 체중이 기록되어 있지 않다면 FCR 역산 추정 (FCR 1.2 가정)
        // 증체량 = 사료량 / FCR
        const weightGain = totalFeedKg / 1.2; // 보수적 FCR 적용
        // 초기 중량 (치어 0.5g 가정)
        const initialWeight = (tank.fish_count * 0.0005);
        const currentTotalWeight = initialWeight + weightGain;

        const totalRevenue = currentTotalWeight * FISH_PRICE;

        // 7. 지표 산출
        const netProfit = totalRevenue - totalCost;
        const roi = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;

        // 예상 생존율 (최근 폐사 기록 반영 필요하지만 여기서는 간략히)
        const survivalRate = 95; // 임시 값

        return {
            tankId,
            period: Math.floor(daysSinceStocking) + '일차',
            productivity: {
                totalFeedKg: totalFeedKg.toFixed(1),
                estimatedWeightKg: currentTotalWeight.toFixed(1),
                fcr: 1.2, // 현재 기준 추정치
                survivalRate: survivalRate
            },
            financial: {
                revenue: Math.floor(totalRevenue),
                cost: {
                    total: Math.floor(totalCost),
                    feed: Math.floor(costFeed),
                    elec: Math.floor(costElec),
                    fry: Math.floor(costFry)
                },
                netProfit: Math.floor(netProfit),
                roi: parseFloat(roi.toFixed(2))
            },
            evaluation: this.evaluatePerformance(roi, daysSinceStocking)
        };
    }

    // 성과 평가 등급 산정
    evaluatePerformance(roi, days) {
        if (days < 30) return { grade: 'N/A', comment: '초기 사육 단계입니다.' };

        if (roi > 50) return { grade: 'S', comment: '최상위 경영 성과입니다. 현재 추세 유지 권장.' };
        if (roi > 30) return { grade: 'A', comment: '우수한 수익률을 보이고 있습니다.' };
        if (roi > 10) return { grade: 'B', comment: '양호하지만 사료 효율 개선이 필요합니다.' };
        if (roi > 0) return { grade: 'C', comment: '손익분기점을 넘겼으나 수익성이 낮습니다.' };
        return { grade: 'D', comment: '현재 적자 상태입니다. 급이량 조절 및 폐사 원인 분석이 시급합니다.' };
    }

    // 리포트 생성 및 저장
    async generateMonthlyReport(tankId) {
        const analysis = await this.calculateROI(tankId);

        // 날짜 계산 (지난 달 1일 ~ 말일)
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);

        const query = `
            INSERT INTO business_reports 
            (tank_id, report_type, period_start, period_end, survival_rate, fcr, total_weight_gain, 
             total_revenue, feed_cost, elec_cost, net_profit, roi, grade, comments)
            VALUES ($1, 'MONTHLY', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *
        `;

        const values = [
            tankId,
            start,
            end,
            analysis.productivity.survivalRate,
            analysis.productivity.fcr,
            analysis.productivity.estimatedWeightKg, // 증체량 (간략히 총중량 사용)
            analysis.financial.revenue,
            analysis.financial.cost.feed,
            analysis.financial.cost.elec,
            analysis.financial.netProfit,
            analysis.financial.roi,
            analysis.evaluation.grade,
            analysis.evaluation.comment
        ];

        const result = await db.query(query, values);
        return result.rows[0];
    }
}

module.exports = new BusinessService();
