/**
 * 센서 데이터 API 라우트
 * 
 * 엔드포인트:
 * - GET  /api/sensors/:tankId/current   - 최신 센서 데이터
 * - GET  /api/sensors/:tankId/history   - 과거 센서 데이터
 * - GET  /api/sensors/:tankId/stats     - 통계 (평균, 최소, 최대)
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');

/**
 * GET /api/sensors/:tankId/current
 * 최신 센서 데이터 조회
 */
router.get('/:tankId/current', async (req, res, next) => {
    try {
        const { tankId } = req.params;

        const result = await db.query(`
            SELECT 
                time, temperature, oxygen, ph, 
                turbidity, ammonia, salinity, water_level
            FROM sensor_readings
            WHERE tank_id = $1
            ORDER BY time DESC
            LIMIT 1
        `, [tankId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: '센서 데이터가 없습니다' });
        }

        const data = result.rows[0];
        res.json({
            tankId,
            timestamp: data.time,
            temperature: parseFloat(data.temperature),
            oxygen: parseFloat(data.oxygen),
            ph: parseFloat(data.ph),
            turbidity: data.turbidity ? parseFloat(data.turbidity) : null,
            ammonia: data.ammonia ? parseFloat(data.ammonia) : null,
            salinity: data.salinity ? parseFloat(data.salinity) : null,
            waterLevel: data.water_level ? parseFloat(data.water_level) : null
        });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/sensors/:tankId/history
 * 과거 센서 데이터 조회 (시계열)
 * 
 * 쿼리 파라미터:
 * - period: 1h, 6h, 24h, 7d, 30d (기본: 24h)
 * - interval: 1m, 5m, 15m, 1h (기본: period에 따라 자동)
 */
router.get('/:tankId/history', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { period = '24h' } = req.query;

        // 기간 파싱
        const periodMap = {
            '1h': { interval: '1 hour', bucket: '1 minute' },
            '6h': { interval: '6 hours', bucket: '5 minutes' },
            '24h': { interval: '24 hours', bucket: '15 minutes' },
            '7d': { interval: '7 days', bucket: '1 hour' },
            '30d': { interval: '30 days', bucket: '6 hours' }
        };

        const config = periodMap[period] || periodMap['24h'];

        // TimescaleDB time_bucket 함수 사용 (자동 다운샘플링)
        const result = await db.query(`
            SELECT 
                time_bucket($2::interval, time) AS bucket,
                AVG(temperature) AS temperature,
                AVG(oxygen) AS oxygen,
                AVG(ph) AS ph,
                MIN(oxygen) AS min_oxygen,
                MAX(temperature) AS max_temperature
            FROM sensor_readings
            WHERE tank_id = $1
              AND time > NOW() - $3::interval
            GROUP BY bucket
            ORDER BY bucket ASC
        `, [tankId, config.bucket, config.interval]);

        res.json({
            tankId,
            period,
            interval: config.bucket,
            dataPoints: result.rows.length,
            data: result.rows.map(row => ({
                time: row.bucket,
                temperature: row.temperature ? parseFloat(row.temperature) : null,
                oxygen: row.oxygen ? parseFloat(row.oxygen) : null,
                ph: row.ph ? parseFloat(row.ph) : null,
                minOxygen: row.min_oxygen ? parseFloat(row.min_oxygen) : null,
                maxTemperature: row.max_temperature ? parseFloat(row.max_temperature) : null
            }))
        });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/sensors/:tankId/stats
 * 통계 데이터 조회
 */
router.get('/:tankId/stats', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { period = '24h' } = req.query;

        const periodMap = {
            '24h': '24 hours',
            '7d': '7 days',
            '30d': '30 days'
        };

        const interval = periodMap[period] || '24 hours';

        const result = await db.query(`
            SELECT 
                AVG(temperature) AS avg_temperature,
                MIN(temperature) AS min_temperature,
                MAX(temperature) AS max_temperature,
                AVG(oxygen) AS avg_oxygen,
                MIN(oxygen) AS min_oxygen,
                MAX(oxygen) AS max_oxygen,
                AVG(ph) AS avg_ph,
                MIN(ph) AS min_ph,
                MAX(ph) AS max_ph,
                COUNT(*) AS sample_count
            FROM sensor_readings
            WHERE tank_id = $1
              AND time > NOW() - $2::interval
        `, [tankId, interval]);

        const stats = result.rows[0];

        res.json({
            tankId,
            period,
            stats: {
                temperature: {
                    avg: stats.avg_temperature ? parseFloat(stats.avg_temperature).toFixed(2) : null,
                    min: stats.min_temperature ? parseFloat(stats.min_temperature).toFixed(2) : null,
                    max: stats.max_temperature ? parseFloat(stats.max_temperature).toFixed(2) : null
                },
                oxygen: {
                    avg: stats.avg_oxygen ? parseFloat(stats.avg_oxygen).toFixed(2) : null,
                    min: stats.min_oxygen ? parseFloat(stats.min_oxygen).toFixed(2) : null,
                    max: stats.max_oxygen ? parseFloat(stats.max_oxygen).toFixed(2) : null
                },
                ph: {
                    avg: stats.avg_ph ? parseFloat(stats.avg_ph).toFixed(2) : null,
                    min: stats.min_ph ? parseFloat(stats.min_ph).toFixed(2) : null,
                    max: stats.max_ph ? parseFloat(stats.max_ph).toFixed(2) : null
                },
                sampleCount: parseInt(stats.sample_count)
            }
        });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/sensors/all/current
 * 모든 수조의 최신 센서 데이터
 */
router.get('/all/current', async (req, res, next) => {
    try {
        // LATERAL 조인으로 각 수조의 최신 데이터 조회
        const result = await db.query(`
            SELECT DISTINCT ON (t.id)
                t.id AS tank_id,
                t.name AS tank_name,
                t.status,
                sr.time,
                sr.temperature,
                sr.oxygen,
                sr.ph
            FROM tanks t
            LEFT JOIN LATERAL (
                SELECT * FROM sensor_readings
                WHERE tank_id = t.id
                ORDER BY time DESC
                LIMIT 1
            ) sr ON true
            ORDER BY t.id, sr.time DESC
        `);

        res.json({
            tanks: result.rows.map(row => ({
                tankId: row.tank_id,
                tankName: row.tank_name,
                status: row.status,
                lastUpdated: row.time,
                sensors: {
                    temperature: row.temperature ? parseFloat(row.temperature) : null,
                    oxygen: row.oxygen ? parseFloat(row.oxygen) : null,
                    ph: row.ph ? parseFloat(row.ph) : null
                }
            }))
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
