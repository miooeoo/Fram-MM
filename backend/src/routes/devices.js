/**
 * 기기 제어 API 라우트
 * 
 * 엔드포인트:
 * - GET    /api/devices/:tankId          - 수조의 모든 기기 상태 조회
 * - POST   /api/devices/:tankId/control  - 기기 제어 명령
 * - GET    /api/devices/:tankId/logs     - 기기 작동 로그 조회
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');
const mqttService = require('../services/mqttService');

/**
 * GET /api/devices/:tankId
 * 수조의 모든 기기 상태 조회
 */
router.get('/:tankId', async (req, res, next) => {
    try {
        const { tankId } = req.params;

        const result = await db.query(`
            SELECT 
                id, device_type, name, model, 
                is_online, is_active, last_seen
            FROM devices
            WHERE tank_id = $1
            ORDER BY device_type
        `, [tankId]);

        // 기기 타입별로 그룹화
        const devices = {};
        result.rows.forEach(device => {
            devices[device.device_type] = {
                id: device.id,
                name: device.name || device.device_type,
                model: device.model,
                isOnline: device.is_online,
                isActive: device.is_active,
                lastSeen: device.last_seen
            };
        });

        res.json({
            tankId,
            devices,
            updatedAt: new Date().toISOString()
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/devices/:tankId/control
 * 기기 제어 명령
 * 
 * 요청 본문:
 * {
 *   "device": "oxygen_pump",  // 기기 종류
 *   "action": "on"            // on 또는 off
 * }
 */
router.post('/:tankId/control', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { device, action } = req.body;

        // 유효성 검사
        const validDevices = ['oxygen_pump', 'heater', 'cooler', 'light', 'feeder', 'aerator', 'water_pump'];
        const validActions = ['on', 'off'];

        if (!validDevices.includes(device)) {
            return res.status(400).json({
                error: '유효하지 않은 기기입니다',
                validDevices
            });
        }

        if (!validActions.includes(action)) {
            return res.status(400).json({
                error: '유효하지 않은 액션입니다',
                validActions
            });
        }

        // MQTT로 제어 명령 전송
        const command = await mqttService.sendDeviceCommand(
            tankId,
            device,
            action === 'on',
            'app'  // 앱에서 실행
        );

        // 디바이스 상태 업데이트 (실제로는 MQTT 응답 후 업데이트하는 것이 좋음)
        await db.query(`
            UPDATE devices 
            SET is_active = $1, last_seen = NOW()
            WHERE tank_id = $2 AND device_type = $3
        `, [action === 'on', tankId, device]);

        res.json({
            success: true,
            tankId,
            device,
            action,
            command,
            message: `${device} ${action === 'on' ? '가동' : '정지'} 명령이 전송되었습니다.`
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/devices/:tankId/control-all
 * 모든 기기 일괄 제어 (비상 정지 등)
 */
router.post('/:tankId/control-all', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { action, devices } = req.body;

        // 여러 기기에 명령 전송
        const results = [];
        for (const device of devices) {
            const command = await mqttService.sendDeviceCommand(
                tankId,
                device,
                action === 'on',
                'app'
            );
            results.push({ device, command });
        }

        res.json({
            success: true,
            tankId,
            action,
            results
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/devices/emergency-stop
 * 비상 정지 - 모든 수조의 모든 기기 정지
 */
router.post('/emergency-stop', async (req, res, next) => {
    try {
        // 모든 수조 조회
        const tanksResult = await db.query('SELECT id FROM tanks');
        const tanks = tanksResult.rows;

        const devices = ['oxygen_pump', 'heater', 'cooler', 'light', 'feeder', 'aerator', 'water_pump'];

        // 모든 기기 정지
        for (const tank of tanks) {
            for (const device of devices) {
                await mqttService.sendDeviceCommand(tank.id, device, false, 'emergency');
            }
        }

        // 모든 기기 상태 업데이트
        await db.query(`UPDATE devices SET is_active = false`);

        res.json({
            success: true,
            message: '비상 정지가 실행되었습니다. 모든 기기가 정지되었습니다.',
            affectedTanks: tanks.length
        });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/devices/:tankId/logs
 * 기기 작동 로그 조회
 */
router.get('/:tankId/logs', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { limit = 50, offset = 0 } = req.query;

        const result = await db.query(`
            SELECT 
                dl.id, dl.action, dl.triggered_by, dl.message, dl.created_at,
                d.device_type, d.name as device_name
            FROM device_logs dl
            LEFT JOIN devices d ON d.id = dl.device_id
            WHERE dl.tank_id = $1
            ORDER BY dl.created_at DESC
            LIMIT $2 OFFSET $3
        `, [tankId, parseInt(limit), parseInt(offset)]);

        res.json({
            tankId,
            logs: result.rows,
            count: result.rows.length
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
