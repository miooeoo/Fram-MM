/**
 * 데이터베이스 마이그레이션 스크립트
 * 
 * 실행 방법: npm run db:migrate
 * 
 * 이 스크립트는 다음 테이블을 생성합니다:
 * 1. users - 사용자 정보
 * 2. farms - 양식장 정보
 * 3. tanks - 수조 정보
 * 4. devices - 기기 정보
 * 5. sensor_readings - 센서 데이터 (TimescaleDB Hypertable)
 * 6. device_logs - 기기 작동 로그
 * 7. alerts - 경보 이력
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function migrate() {
    const client = await pool.connect();

    try {
        console.log('🔄 마이그레이션 시작...\n');

        // ============================================
        // 1. TimescaleDB 확장 활성화
        // ============================================
        console.log('1️⃣ TimescaleDB 확장 활성화...');
        await client.query(`
            CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
        `);
        console.log('   ✅ TimescaleDB 활성화됨\n');

        // ============================================
        // 2. 사용자 테이블
        // ============================================
        console.log('2️⃣ users 테이블 생성...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                name VARCHAR(100) NOT NULL,
                role VARCHAR(20) DEFAULT 'operator',  -- admin, manager, operator
                phone VARCHAR(20),
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            );
            
            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        `);
        console.log('   ✅ users 테이블 생성됨\n');

        // ============================================
        // 3. 양식장 테이블
        // ============================================
        console.log('3️⃣ farms 테이블 생성...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS farms (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name VARCHAR(100) NOT NULL,
                location VARCHAR(255),
                owner_id UUID REFERENCES users(id),
                latitude DECIMAL(10, 8),
                longitude DECIMAL(11, 8),
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            );
        `);
        console.log('   ✅ farms 테이블 생성됨\n');

        // ============================================
        // 4. 수조 테이블
        // ============================================
        console.log('4️⃣ tanks 테이블 생성...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS tanks (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
                name VARCHAR(100) NOT NULL,
                type VARCHAR(50),              -- 친어, 치어, 성어
                capacity_liters INTEGER,       -- 용량 (리터)
                fish_count INTEGER,            -- 현재 어류 수
                fish_species VARCHAR(100),     -- 어종
                target_weight DECIMAL(10, 2),  -- 목표 출하 중량 (g)
                stocking_date DATE,            -- 입식일
                status VARCHAR(20) DEFAULT 'normal',  -- normal, warning, critical
                image_url TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            );
            
            CREATE INDEX IF NOT EXISTS idx_tanks_farm ON tanks(farm_id);
            CREATE INDEX IF NOT EXISTS idx_tanks_status ON tanks(status);
        `);
        console.log('   ✅ tanks 테이블 생성됨\n');

        // ============================================
        // 5. 기기 테이블
        // ============================================
        console.log('5️⃣ devices 테이블 생성...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS devices (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tank_id UUID REFERENCES tanks(id) ON DELETE CASCADE,
                device_type VARCHAR(50) NOT NULL,  -- oxygen_pump, heater, cooler, light, feeder, aerator
                name VARCHAR(100),
                model VARCHAR(100),
                is_online BOOLEAN DEFAULT false,
                is_active BOOLEAN DEFAULT false,   -- 현재 작동 상태
                last_seen TIMESTAMPTZ,
                mqtt_topic VARCHAR(255),           -- 제어용 MQTT 토픽
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            
            CREATE INDEX IF NOT EXISTS idx_devices_tank ON devices(tank_id);
            CREATE INDEX IF NOT EXISTS idx_devices_type ON devices(device_type);
        `);
        console.log('   ✅ devices 테이블 생성됨\n');

        // ============================================
        // 6. 센서 데이터 테이블 (TimescaleDB Hypertable)
        // ============================================
        console.log('6️⃣ sensor_readings 테이블 생성 (Hypertable)...');

        // 먼저 테이블이 존재하면 삭제 (개발 환경에서만)
        // await client.query('DROP TABLE IF EXISTS sensor_readings CASCADE;');

        await client.query(`
            CREATE TABLE IF NOT EXISTS sensor_readings (
                time TIMESTAMPTZ NOT NULL,
                tank_id UUID NOT NULL,
                temperature DECIMAL(5, 2),     -- 수온 (°C)
                oxygen DECIMAL(5, 2),          -- 용존산소 (mg/L)
                ph DECIMAL(4, 2),              -- pH
                turbidity DECIMAL(6, 2),       -- 탁도 (NTU)
                ammonia DECIMAL(5, 3),         -- 암모니아 (mg/L)
                salinity DECIMAL(5, 2),        -- 염도 (ppt)
                water_level DECIMAL(5, 2)      -- 수위 (cm)
            );
        `);

        // Hypertable로 변환 (7일 단위 파티셔닝)
        try {
            await client.query(`
                SELECT create_hypertable(
                    'sensor_readings', 
                    'time',
                    chunk_time_interval => INTERVAL '7 days',
                    if_not_exists => TRUE
                );
            `);
        } catch (e) {
            console.log('   ⚠️ Hypertable 이미 존재함');
        }

        // 인덱스 생성
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_sensor_tank_time 
            ON sensor_readings (tank_id, time DESC);
        `);

        console.log('   ✅ sensor_readings Hypertable 생성됨\n');

        // ============================================
        // 7. 기기 작동 로그 테이블
        // ============================================
        console.log('7️⃣ device_logs 테이블 생성...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS device_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
                tank_id UUID REFERENCES tanks(id) ON DELETE CASCADE,
                action VARCHAR(20) NOT NULL,   -- on, off, error
                triggered_by VARCHAR(50),      -- app, automation, emergency
                user_id UUID REFERENCES users(id),
                message TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            
            CREATE INDEX IF NOT EXISTS idx_device_logs_device ON device_logs(device_id);
            CREATE INDEX IF NOT EXISTS idx_device_logs_time ON device_logs(created_at DESC);
        `);
        console.log('   ✅ device_logs 테이블 생성됨\n');

        // ============================================
        // 8. 경보 테이블
        // ============================================
        console.log('8️⃣ alerts 테이블 생성...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS alerts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tank_id UUID REFERENCES tanks(id) ON DELETE CASCADE,
                alert_type VARCHAR(50) NOT NULL,  -- low_oxygen, high_temp, low_temp, etc.
                severity VARCHAR(20) NOT NULL,    -- warning, critical
                message TEXT,
                current_value DECIMAL(10, 2),
                threshold_value DECIMAL(10, 2),
                is_resolved BOOLEAN DEFAULT false,
                resolved_at TIMESTAMPTZ,
                resolved_by UUID REFERENCES users(id),
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            
            CREATE INDEX IF NOT EXISTS idx_alerts_tank ON alerts(tank_id);
            CREATE INDEX IF NOT EXISTS idx_alerts_unresolved ON alerts(is_resolved) WHERE is_resolved = false;
        `);
        console.log('   ✅ alerts 테이블 생성됨\n');

        // ============================================
        // 9. 연속 집계 뷰 (데이터 다운샘플링)
        // ============================================
        console.log('9️⃣ 연속 집계 뷰 생성 (1시간 평균)...');
        try {
            await client.query(`
                CREATE MATERIALIZED VIEW IF NOT EXISTS sensor_readings_hourly
                WITH (timescaledb.continuous) AS
                SELECT
                    time_bucket('1 hour', time) AS bucket,
                    tank_id,
                    AVG(temperature) AS avg_temperature,
                    MIN(temperature) AS min_temperature,
                    MAX(temperature) AS max_temperature,
                    AVG(oxygen) AS avg_oxygen,
                    MIN(oxygen) AS min_oxygen,
                    MAX(oxygen) AS max_oxygen,
                    AVG(ph) AS avg_ph,
                    COUNT(*) AS sample_count
                FROM sensor_readings
                GROUP BY bucket, tank_id
                WITH NO DATA;
            `);

            // 자동 갱신 정책 추가
            await client.query(`
                SELECT add_continuous_aggregate_policy('sensor_readings_hourly',
                    start_offset => INTERVAL '3 hours',
                    end_offset => INTERVAL '1 hour',
                    schedule_interval => INTERVAL '1 hour',
                    if_not_exists => TRUE
                );
            `);
        } catch (e) {
            console.log('   ⚠️ 연속 집계 뷰 이미 존재함');
        }
        console.log('   ✅ 연속 집계 뷰 생성됨\n');

        // ============================================
        // 10. 데이터 보존 정책
        // ============================================
        console.log('🔟 데이터 보존 정책 설정...');
        try {
            // 원본 데이터: 30일 보존
            await client.query(`
                SELECT add_retention_policy('sensor_readings', 
                    INTERVAL '30 days',
                    if_not_exists => TRUE
                );
            `);

            // 압축 정책: 7일 이후 압축
            await client.query(`
                ALTER TABLE sensor_readings SET (
                    timescaledb.compress,
                    timescaledb.compress_segmentby = 'tank_id'
                );
            `);

            await client.query(`
                SELECT add_compression_policy('sensor_readings', 
                    INTERVAL '7 days',
                    if_not_exists => TRUE
                );
            `);
        } catch (e) {
            console.log('   ⚠️ 정책 설정 중 오류 (이미 존재할 수 있음):', e.message);
        }
        console.log('   ✅ 데이터 보존 정책 설정됨\n');

        console.log('═══════════════════════════════════════');
        console.log('✅ 마이그레이션 완료!');
        console.log('═══════════════════════════════════════\n');

    } catch (error) {
        console.error('❌ 마이그레이션 실패:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

migrate().catch(console.error);
