/**
 * 수조 API 라우트
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');

/**
 * GET /api/tanks
 * 모든 수조 조회
 */
router.get('/', async (req, res, next) => {
    try {
        const result = await db.query(`
            SELECT 
                t.*,
                (SELECT COUNT(*) FROM devices d WHERE d.tank_id = t.id AND d.is_online = true) as online_devices,
                (SELECT COUNT(*) FROM alerts a WHERE a.tank_id = t.id AND a.is_resolved = false) as active_alerts
            FROM tanks t
            ORDER BY 
                CASE WHEN t.status = 'critical' THEN 0 
                     WHEN t.status = 'warning' THEN 1 
                     ELSE 2 END,
                t.name
        `);

        res.json({ tanks: result.rows });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/tanks/:id
 * 특정 수조 상세 조회
 */
router.get('/:id', async (req, res, next) => {
    try {
        const { id } = req.params;

        const tankResult = await db.query(`
            SELECT * FROM tanks WHERE id = $1
        `, [id]);

        if (tankResult.rows.length === 0) {
            return res.status(404).json({ error: '수조를 찾을 수 없습니다' });
        }

        const tank = tankResult.rows[0];

        // 최신 센서 데이터
        const sensorResult = await db.query(`
            SELECT * FROM sensor_readings 
            WHERE tank_id = $1 
            ORDER BY time DESC LIMIT 1
        `, [id]);

        // 기기 상태
        const devicesResult = await db.query(`
            SELECT * FROM devices WHERE tank_id = $1
        `, [id]);

        // 활성 경보
        const alertsResult = await db.query(`
            SELECT * FROM alerts 
            WHERE tank_id = $1 AND is_resolved = false
            ORDER BY created_at DESC
        `, [id]);

        res.json({
            ...tank,
            currentSensors: sensorResult.rows[0] || null,
            devices: devicesResult.rows,
            activeAlerts: alertsResult.rows
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/tanks
 * 수조 생성
 */
router.post('/', async (req, res, next) => {
    try {
        const { name, type, capacity_liters, fish_count, fish_species, target_weight, stocking_date, farm_id } = req.body;

        const result = await db.query(`
            INSERT INTO tanks (farm_id, name, type, capacity_liters, fish_count, fish_species, target_weight, stocking_date)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [farm_id, name, type, capacity_liters, fish_count, fish_species, target_weight, stocking_date]);

        const tank = result.rows[0];

        // 기본 기기 생성
        const defaultDevices = ['oxygen_pump', 'heater', 'cooler', 'light', 'feeder', 'aerator'];
        for (const deviceType of defaultDevices) {
            await db.query(`
                INSERT INTO devices (tank_id, device_type, name, is_online, is_active)
                VALUES ($1, $2, $3, false, false)
            `, [tank.id, deviceType, deviceType]);
        }

        res.status(201).json(tank);

    } catch (error) {
        next(error);
    }
});

/**
 * PATCH /api/tanks/:id
 * 수조 정보 수정
 */
router.patch('/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const allowedFields = ['name', 'type', 'capacity_liters', 'fish_count', 'fish_species', 'target_weight', 'stocking_date', 'status', 'image_url'];
        const fields = [];
        const values = [];
        let paramIndex = 1;

        for (const [key, value] of Object.entries(updates)) {
            if (allowedFields.includes(key)) {
                fields.push(`${key} = $${paramIndex}`);
                values.push(value);
                paramIndex++;
            }
        }

        if (fields.length === 0) {
            return res.status(400).json({ error: '수정할 필드가 없습니다' });
        }

        fields.push(`updated_at = NOW()`);
        values.push(id);

        const result = await db.query(`
            UPDATE tanks SET ${fields.join(', ')}
            WHERE id = $${paramIndex}
            RETURNING *
        `, values);

        res.json(result.rows[0]);

    } catch (error) {
        next(error);
    }
});

module.exports = router;
