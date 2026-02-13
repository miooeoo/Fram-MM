/**
 * MQTT 서비스 - 센서 데이터 수신 및 기기 제어
 * 
 * MQTT(Message Queuing Telemetry Transport)는 IoT에서 가장 많이 사용되는 
 * 경량 메시지 프로토콜입니다.
 * 
 * 토픽 구조:
 * - farm/{farmId}/sensors/{tankId}         : 센서 데이터 수신 (구독)
 * - farm/{farmId}/devices/{tankId}/command : 기기 제어 명령 (발행)
 * - farm/{farmId}/devices/{tankId}/status  : 기기 상태 수신 (구독)
 * - farm/{farmId}/alerts/{tankId}          : 경보 발행
 */

const mqtt = require('mqtt');
const db = require('../database/connection');
const websocketService = require('./websocketService');
const alertService = require('./alertService');

let client = null;

// 센서 임계값 설정
const THRESHOLDS = {
    oxygen: { min: 5.0, critical: 4.0 },      // mg/L
    temperature: { min: 18, max: 28, critical_low: 15, critical_high: 32 },  // °C
    ph: { min: 6.5, max: 8.5 },
};

module.exports = {
    /**
     * MQTT 브로커 연결
     */
    async connect() {
        return new Promise((resolve, reject) => {
            const brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';

            client = mqtt.connect(brokerUrl, {
                clientId: `muloream-server-${Date.now()}`,
                username: process.env.MQTT_USERNAME,
                password: process.env.MQTT_PASSWORD,
                clean: true,
                reconnectPeriod: 5000,  // 5초마다 재연결 시도
                connectTimeout: 10000,
            });

            client.on('connect', () => {
                console.log('✅ MQTT 브로커 연결됨');

                // 토픽 구독
                this.subscribeToTopics();
                resolve();
            });

            client.on('error', (error) => {
                console.error('MQTT 에러:', error);
                reject(error);
            });

            client.on('message', (topic, message) => {
                this.handleMessage(topic, message);
            });

            client.on('reconnect', () => {
                console.log('🔄 MQTT 재연결 시도...');
            });

            client.on('offline', () => {
                console.log('⚠️ MQTT 오프라인');
            });
        });
    },

    /**
     * 토픽 구독
     */
    subscribeToTopics() {
        const topics = [
            'farm/+/sensors/+',      // 모든 양식장의 모든 수조 센서
            'farm/+/devices/+/status', // 기기 상태
        ];

        topics.forEach(topic => {
            client.subscribe(topic, { qos: 1 }, (err) => {
                if (err) {
                    console.error(`토픽 구독 실패: ${topic}`, err);
                } else {
                    console.log(`📥 토픽 구독: ${topic}`);
                }
            });
        });
    },

    /**
     * 메시지 처리
     */
    async handleMessage(topic, message) {
        try {
            const payload = JSON.parse(message.toString());
            const topicParts = topic.split('/');

            // farm/{farmId}/sensors/{tankId}
            if (topicParts[2] === 'sensors') {
                await this.handleSensorData(topicParts[3], payload);
            }
            // farm/{farmId}/devices/{tankId}/status
            else if (topicParts[2] === 'devices' && topicParts[4] === 'status') {
                await this.handleDeviceStatus(topicParts[3], payload);
            }
        } catch (error) {
            console.error('메시지 처리 에러:', error);
        }
    },

    /**
     * 센서 데이터 처리
     * 
     * @param {string} tankId - 수조 ID
     * @param {Object} data - 센서 데이터
     */
    async handleSensorData(tankId, data) {
        console.log(`📊 센서 데이터 수신 [${tankId}]:`, data);

        // 1. 데이터베이스에 저장
        await db.query(`
            INSERT INTO sensor_readings (time, tank_id, temperature, oxygen, ph, turbidity, ammonia, salinity, water_level)
            VALUES (NOW(), $1, $2, $3, $4, $5, $6, $7, $8)
        `, [
            tankId,
            data.temperature,
            data.oxygen,
            data.ph,
            data.turbidity || null,
            data.ammonia || null,
            data.salinity || null,
            data.water_level || null
        ]);

        // 2. 임계값 체크 및 경보 생성
        await this.checkThresholds(tankId, data);

        // 3. 수조 상태 업데이트
        await this.updateTankStatus(tankId, data);

        // 4. WebSocket으로 실시간 전송
        websocketService.broadcast(`sensors:${tankId}`, {
            tankId,
            ...data,
            timestamp: new Date().toISOString()
        });
    },

    /**
     * 임계값 체크 및 자동 제어
     */
    async checkThresholds(tankId, data) {
        // 용존산소 체크
        if (data.oxygen !== undefined) {
            if (data.oxygen < THRESHOLDS.oxygen.critical) {
                // 위험: 자동으로 산소 공급기 가동
                await alertService.createAlert(tankId, 'low_oxygen', 'critical', data.oxygen, THRESHOLDS.oxygen.critical);
                await this.sendDeviceCommand(tankId, 'oxygen_pump', true, 'automation');
            } else if (data.oxygen < THRESHOLDS.oxygen.min) {
                await alertService.createAlert(tankId, 'low_oxygen', 'warning', data.oxygen, THRESHOLDS.oxygen.min);
            }
        }

        // 수온 체크
        if (data.temperature !== undefined) {
            if (data.temperature > THRESHOLDS.temperature.critical_high) {
                await alertService.createAlert(tankId, 'high_temp', 'critical', data.temperature, THRESHOLDS.temperature.critical_high);
                await this.sendDeviceCommand(tankId, 'cooler', true, 'automation');
            } else if (data.temperature < THRESHOLDS.temperature.critical_low) {
                await alertService.createAlert(tankId, 'low_temp', 'critical', data.temperature, THRESHOLDS.temperature.critical_low);
                await this.sendDeviceCommand(tankId, 'heater', true, 'automation');
            }
        }
    },

    /**
     * 수조 상태 업데이트
     */
    async updateTankStatus(tankId, data) {
        let status = 'normal';

        if (data.oxygen < THRESHOLDS.oxygen.critical ||
            data.temperature > THRESHOLDS.temperature.critical_high ||
            data.temperature < THRESHOLDS.temperature.critical_low) {
            status = 'critical';
        } else if (data.oxygen < THRESHOLDS.oxygen.min ||
            data.temperature > THRESHOLDS.temperature.max ||
            data.temperature < THRESHOLDS.temperature.min) {
            status = 'warning';
        }

        await db.query(`
            UPDATE tanks SET status = $1, updated_at = NOW()
            WHERE id = $2
        `, [status, tankId]);
    },

    /**
     * 기기 상태 처리
     */
    async handleDeviceStatus(tankId, data) {
        console.log(`🔧 기기 상태 수신 [${tankId}]:`, data);

        // 기기 상태 업데이트
        for (const [deviceType, isActive] of Object.entries(data)) {
            await db.query(`
                UPDATE devices 
                SET is_active = $1, is_online = true, last_seen = NOW()
                WHERE tank_id = $2 AND device_type = $3
            `, [isActive, tankId, deviceType]);
        }

        // WebSocket으로 상태 전송
        websocketService.broadcast(`devices:${tankId}`, {
            tankId,
            devices: data,
            timestamp: new Date().toISOString()
        });
    },

    /**
     * 기기 제어 명령 전송
     * 
     * @param {string} tankId - 수조 ID
     * @param {string} deviceType - 기기 종류
     * @param {boolean} action - true: 켜기, false: 끄기
     * @param {string} triggeredBy - app, automation, emergency
     */
    async sendDeviceCommand(tankId, deviceType, action, triggeredBy = 'app') {
        if (!client || !client.connected) {
            throw new Error('MQTT 연결이 끊어져 있습니다');
        }

        const topic = `farm/default/devices/${tankId}/command`;
        const payload = {
            [deviceType]: action,
            timestamp: Date.now(),
            triggered_by: triggeredBy
        };

        // MQTT로 명령 전송 (QoS 1: 최소 1회 전달 보장)
        client.publish(topic, JSON.stringify(payload), { qos: 1 }, (err) => {
            if (err) {
                console.error('기기 명령 전송 실패:', err);
            } else {
                console.log(`📤 기기 명령 전송 [${tankId}]:`, payload);
            }
        });

        // 로그 저장
        await db.query(`
            INSERT INTO device_logs (tank_id, action, triggered_by, message, created_at)
            VALUES ($1, $2, $3, $4, NOW())
        `, [tankId, action ? 'on' : 'off', triggeredBy, `${deviceType} ${action ? '가동' : '정지'}`]);

        return payload;
    },

    /**
     * 연결 해제
     */
    disconnect() {
        if (client) {
            client.end();
        }
    },

    /**
     * 클라이언트 반환 (고급 사용)
     */
    getClient() {
        return client;
    }
};
