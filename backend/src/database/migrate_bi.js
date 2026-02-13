/**
 * 경영 관리 및 데이터 자산화(Best Practice)를 위한 스키마 확장 (재시도)
 */

const path = require('path');
const db = require(path.join(__dirname, 'connection'));

async function migrateBusinessIntelligence() {
    console.log('🚀 경영 관리 및 데이터 자산화 스키마 마이그레이션 시작...');

    let client;
    try {
        client = await db.pool.connect();
        await client.query('BEGIN');

        // 1. 경영 설정 테이블 (Business Config)
        await client.query(`
            CREATE TABLE IF NOT EXISTS business_config (
                id SERIAL PRIMARY KEY,
                key VARCHAR(50) UNIQUE NOT NULL,
                value NUMERIC(10, 2) NOT NULL,
                unit VARCHAR(20) NOT NULL,
                description TEXT,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // 기본값 설정
        await client.query(`
            INSERT INTO business_config (key, value, unit, description) VALUES
            ('FEED_PRICE_KG', 1800, 'KRW', 'kg당 사료 평균 단가'),
            ('ELEC_PRICE_KWH', 120, 'KRW', 'kWh당 전기 요금'),
            ('FISH_PRICE_KG', 13000, 'KRW', 'kg당 미꾸라지 도매 시세'),
            ('FRY_PRICE_PER', 30, 'KRW', '치어 마리당 가격')
            ON CONFLICT (key) DO NOTHING;
        `);
        console.log('✅ business_config 테이블 처리 완료');

        // 2. 경영 리포트 테이블 (Business Reports)
        await client.query(`
            CREATE TABLE IF NOT EXISTS business_reports (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tank_id UUID REFERENCES tanks(id),
                report_type VARCHAR(20) NOT NULL,
                period_start DATE NOT NULL,
                period_end DATE NOT NULL,
                survival_rate NUMERIC(5, 2),
                fcr NUMERIC(4, 2),
                total_weight_gain NUMERIC(10, 2),
                total_revenue NUMERIC(15, 2),
                feed_cost NUMERIC(15, 2),
                elec_cost NUMERIC(15, 2),
                other_cost NUMERIC(15, 2),
                net_profit NUMERIC(15, 2),
                roi NUMERIC(6, 2),
                grade VARCHAR(2) DEFAULT 'B',
                comments TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ business_reports 테이블 처리 완료');

        // 3. Best Practice 패턴
        await client.query(`
            CREATE TABLE IF NOT EXISTS best_practice_patterns (
                id SERIAL PRIMARY KEY,
                target_species VARCHAR(50) DEFAULT 'Misgurnus mizolepis',
                growth_stage VARCHAR(20),
                optimal_environment JSONB NOT NULL,
                feeding_strategy JSONB NOT NULL,
                achieved_fcr NUMERIC(4, 2),
                achieved_survival_rate NUMERIC(5, 2),
                source_tank_id UUID REFERENCES tanks(id),
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ best_practice_patterns 테이블 처리 완료');

        // 4. 표준 사육 매뉴얼
        await client.query(`
            CREATE TABLE IF NOT EXISTS standard_manuals (
                id SERIAL PRIMARY KEY,
                version VARCHAR(20) NOT NULL,
                title VARCHAR(100) NOT NULL,
                content JSONB NOT NULL,
                based_on_pattern_id INTEGER REFERENCES best_practice_patterns(id),
                is_active BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ standard_manuals 테이블 처리 완료');

        // 5. Best Practice 추출 함수
        await client.query(`
            CREATE OR REPLACE FUNCTION extract_best_practice(
                p_tank_id UUID, 
                p_start_date TIMESTAMP, 
                p_end_date TIMESTAMP
            ) 
            RETURNS JSONB AS $$
            DECLARE
                v_env_stats JSONB;
                v_feed_stats JSONB;
            BEGIN
                SELECT jsonb_build_object(
                    'temperature', jsonb_build_object(
                        'avg', COALESCE(AVG(temperature), 25),
                        'stddev', COALESCE(STDDEV(temperature), 0),
                        'min', COALESCE(MIN(temperature), 25),
                        'max', COALESCE(MAX(temperature), 25)
                    ),
                    'do', jsonb_build_object(
                        'avg', COALESCE(AVG(oxygen), 6.0),
                        'min', COALESCE(MIN(oxygen), 6.0)
                    ),
                    'ph', jsonb_build_object(
                        'avg', COALESCE(AVG(ph), 7.5),
                        'stability', COALESCE(STDDEV(ph), 0)
                    )
                ) INTO v_env_stats
                FROM sensor_readings
                WHERE tank_id = p_tank_id 
                  AND time BETWEEN p_start_date AND p_end_date;

                SELECT jsonb_build_object(
                    'total_amount_kg', COALESCE(SUM(amount_kg), 0),
                    'avg_daily_amount', COALESCE(AVG(amount_kg), 0),
                    'feeding_count', COUNT(*)
                ) INTO v_feed_stats
                FROM feeding_logs
                WHERE tank_id = p_tank_id
                  AND feeding_time BETWEEN p_start_date AND p_end_date;

                RETURN jsonb_build_object(
                    'environment', v_env_stats,
                    'feeding', v_feed_stats
                );
            END;
            $$ LANGUAGE plpgsql;
        `);
        console.log('✅ extract_best_practice 함수 생성 완료');

        await client.query('COMMIT');
        console.log('🎉 마이그레이션 성공!');

    } catch (e) {
        if (client) await client.query('ROLLBACK');
        console.error('❌ 마이그레이션 실패:', e);
        process.exit(1);
    } finally {
        if (client) client.release();
        // db.pool.end() 호출은 connection.js 구조에 따라 다름. 여기서는 생략하고 process.exit로 종료
    }
}

if (require.main === module) {
    migrateBusinessIntelligence().then(() => {
        // 잠시 대기 후 종료 (비동기 로그 등 처리)
        setTimeout(() => process.exit(0), 1000);
    });
}
