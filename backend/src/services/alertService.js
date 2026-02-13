/**
 * 경보 서비스 - 알림 생성 및 관리
 */

const db = require('../database/connection');
const websocketService = require('./websocketService');

module.exports = {
    /**
     * 경보 생성
     */
    async createAlert(tankId, alertType, severity, currentValue, thresholdValue) {
        // 동일한 활성 경보가 있는지 확인 (중복 방지)
        const existing = await db.query(`
            SELECT id FROM alerts 
            WHERE tank_id = $1 AND alert_type = $2 AND is_resolved = false
            AND created_at > NOW() - INTERVAL '5 minutes'
        `, [tankId, alertType]);

        if (existing.rows.length > 0) {
            return null;  // 최근 5분 내 동일 경보가 있으면 스킵
        }

        // 메시지 생성
        const messages = {
            low_oxygen: `용존산소 부족: ${currentValue}mg/L (기준: ${thresholdValue}mg/L)`,
            high_temp: `수온 과열: ${currentValue}°C (기준: ${thresholdValue}°C)`,
            low_temp: `수온 저하: ${currentValue}°C (기준: ${thresholdValue}°C)`,
            high_ph: `pH 과다: ${currentValue} (기준: ${thresholdValue})`,
            low_ph: `pH 부족: ${currentValue} (기준: ${thresholdValue})`,
        };

        const message = messages[alertType] || `경보: ${alertType}`;

        // 경보 저장
        const result = await db.query(`
            INSERT INTO alerts (tank_id, alert_type, severity, message, current_value, threshold_value)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [tankId, alertType, severity, message, currentValue, thresholdValue]);

        const alert = result.rows[0];

        // WebSocket으로 경보 브로드캐스트
        websocketService.broadcastAll({
            type: 'alert',
            alert: {
                id: alert.id,
                tankId,
                alertType,
                severity,
                message,
                currentValue,
                thresholdValue,
                createdAt: alert.created_at
            }
        });

        console.log(`🚨 경보 생성 [${tankId}]: ${message}`);
        return alert;
    },

    /**
     * 경보 해결
     */
    async resolveAlert(alertId, userId) {
        const result = await db.query(`
            UPDATE alerts 
            SET is_resolved = true, resolved_at = NOW(), resolved_by = $2
            WHERE id = $1
            RETURNING *
        `, [alertId, userId]);

        return result.rows[0];
    },

    /**
     * 활성 경보 조회
     */
    async getActiveAlerts(tankId = null) {
        let query = `
            SELECT a.*, t.name as tank_name
            FROM alerts a
            JOIN tanks t ON t.id = a.tank_id
            WHERE a.is_resolved = false
        `;
        const params = [];

        if (tankId) {
            query += ` AND a.tank_id = $1`;
            params.push(tankId);
        }

        query += ` ORDER BY a.created_at DESC`;

        const result = await db.query(query, params);
        return result.rows;
    }
};
