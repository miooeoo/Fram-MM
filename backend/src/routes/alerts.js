/**
 * 경보 API 라우트
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');
const alertService = require('../services/alertService');

/**
 * GET /api/alerts
 * 모든 활성 경보 조회
 */
router.get('/', async (req, res, next) => {
    try {
        const { resolved = 'false', tankId } = req.query;

        const alerts = await alertService.getActiveAlerts(tankId);
        res.json({ alerts });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/alerts/history
 * 경보 이력 조회
 */
router.get('/history', async (req, res, next) => {
    try {
        const { limit = 50, offset = 0, tankId } = req.query;

        let query = `
            SELECT a.*, t.name as tank_name
            FROM alerts a
            JOIN tanks t ON t.id = a.tank_id
        `;
        const params = [];

        if (tankId) {
            query += ` WHERE a.tank_id = $1`;
            params.push(tankId);
        }

        query += ` ORDER BY a.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(parseInt(limit), parseInt(offset));

        const result = await db.query(query, params);

        res.json({
            alerts: result.rows,
            count: result.rows.length
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/alerts/:id/resolve
 * 경보 해결 처리
 */
router.post('/:id/resolve', async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.body.userId || null;  // 실제로는 JWT에서 추출

        const alert = await alertService.resolveAlert(id, userId);

        if (!alert) {
            return res.status(404).json({ error: '경보를 찾을 수 없습니다' });
        }

        res.json({
            success: true,
            alert
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
