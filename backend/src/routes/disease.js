/**
 * 질병 역추적 API 라우트
 * 
 * 엔드포인트:
 * - POST /api/disease/report        - 질병 신고
 * - POST /api/disease/:id/analyze   - AI 원인 분석
 * - GET  /api/disease/:tankId       - 수조별 질병 이력
 * - PATCH /api/disease/:id/resolve  - 질병 해결 처리
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');

/**
 * POST /api/disease/report
 * 질병 신고
 */
router.post('/report', async (req, res, next) => {
    try {
        const {
            tankId,
            diseaseType,
            severity,
            affectedCount,
            symptoms,
            photos
        } = req.body;

        if (!tankId || !diseaseType) {
            return res.status(400).json({ error: '수조ID와 질병유형은 필수입니다' });
        }

        const result = await db.query(`
            INSERT INTO disease_logs (
                tank_id, disease_type, severity, 
                affected_count, symptoms, photos
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [tankId, diseaseType, severity || 'moderate', affectedCount, symptoms, photos]);

        const diseaseLog = result.rows[0];

        res.status(201).json({
            success: true,
            message: '질병 신고가 접수되었습니다. AI 분석을 시작합니다.',
            diseaseLog: diseaseLog,
            nextStep: `/api/disease/${diseaseLog.id}/analyze 를 호출하여 원인 분석`
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/disease/:id/analyze
 * AI 원인 분석 실행
 */
router.post('/:id/analyze', async (req, res, next) => {
    try {
        const { id } = req.params;

        // 질병 유형 확인
        const diseaseResult = await db.query(
            'SELECT disease_type FROM disease_logs WHERE id = $1', [id]
        );

        if (diseaseResult.rows.length === 0) {
            return res.status(404).json({ error: '질병 기록을 찾을 수 없습니다' });
        }

        const diseaseType = diseaseResult.rows[0].disease_type;
        let analysisResult;

        // 질병 유형에 따른 분석 함수 호출
        if (diseaseType === 'LORDOSIS') {
            const result = await db.query('SELECT analyze_lordosis($1)', [id]);
            analysisResult = result.rows[0].analyze_lordosis;
        } else if (['CATARACT', 'BLACK_TAIL'].includes(diseaseType)) {
            const result = await db.query('SELECT analyze_nutritional_deficiency($1)', [id]);
            analysisResult = result.rows[0].analyze_nutritional_deficiency;
        } else {
            // 일반 분석
            analysisResult = await performGeneralAnalysis(id);
        }

        res.json({
            success: true,
            diseaseId: id,
            diseaseType: diseaseType,
            analysis: analysisResult
        });

    } catch (error) {
        next(error);
    }
});

/**
 * 일반 질병 분석 (DB 함수가 없는 경우)
 */
async function performGeneralAnalysis(diseaseLogId) {
    const result = await db.query(`
        WITH disease_info AS (
            SELECT tank_id, reported_at, disease_type
            FROM disease_logs WHERE id = $1
        ),
        recent_conditions AS (
            SELECT 
                AVG(oxygen) AS avg_oxygen,
                MIN(oxygen) AS min_oxygen,
                AVG(temperature) AS avg_temp,
                MAX(temperature) AS max_temp,
                AVG(ph) AS avg_ph
            FROM sensor_readings sr
            JOIN disease_info di ON sr.tank_id = di.tank_id
            WHERE sr.time BETWEEN di.reported_at - INTERVAL '7 days' AND di.reported_at
        )
        SELECT 
            CASE 
                WHEN min_oxygen < 4.0 THEN '저산소 스트레스'
                WHEN avg_temp > 28 THEN '고온 스트레스'
                WHEN avg_ph < 6.5 OR avg_ph > 8.5 THEN 'pH 이상'
                ELSE '추가 검사 필요'
            END AS suspected_cause,
            avg_oxygen, min_oxygen, avg_temp, max_temp, avg_ph
        FROM recent_conditions
    `, [diseaseLogId]);

    // 결과 저장
    await db.query(`
        UPDATE disease_logs 
        SET suspected_causes = $2, analysis_status = 'completed'
        WHERE id = $1
    `, [diseaseLogId, JSON.stringify(result.rows[0])]);

    return result.rows[0];
}

/**
 * GET /api/disease/:tankId
 * 수조별 질병 이력
 */
router.get('/:tankId', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { resolved = 'all' } = req.query;

        let whereClause = 'WHERE tank_id = $1';
        if (resolved === 'false') {
            whereClause += ' AND resolved_at IS NULL';
        } else if (resolved === 'true') {
            whereClause += ' AND resolved_at IS NOT NULL';
        }

        const result = await db.query(`
            SELECT * FROM disease_logs 
            ${whereClause}
            ORDER BY reported_at DESC
        `, [tankId]);

        res.json({
            tankId,
            count: result.rows.length,
            diseases: result.rows
        });

    } catch (error) {
        next(error);
    }
});

/**
 * PATCH /api/disease/:id/resolve
 * 질병 해결 처리
 */
router.patch('/:id/resolve', async (req, res, next) => {
    try {
        const { id } = req.params;
        const { treatmentApplied, treatmentResult, notes } = req.body;

        const result = await db.query(`
            UPDATE disease_logs 
            SET 
                resolved_at = NOW(),
                treatment_applied = COALESCE($2, treatment_applied),
                treatment_result = COALESCE($3, treatment_result)
            WHERE id = $1
            RETURNING *
        `, [id, treatmentApplied, treatmentResult]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: '질병 기록을 찾을 수 없습니다' });
        }

        res.json({
            success: true,
            message: '질병이 해결 처리되었습니다',
            disease: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
