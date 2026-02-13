/**
 * 지능형 복합 환경 제어 시스템 - DB 마이그레이션
 * 
 * 추가 테이블:
 * - feed_products: 사료 제품 정보
 * - feed_amino_acids: 아미노산 프로필
 * - feeding_logs: 급이 기록
 * - disease_logs: 질병 기록 및 역추적
 * - heavy_metal_readings: 중금속 모니터링
 */

const db = require('./connection');

async function migrateAdvanced() {
    console.log('🧬 지능형 환경 제어 시스템 마이그레이션 시작...\n');

    try {
        await db.connect();

        // ============================================
        // 1. 사료 영양소 테이블
        // ============================================
        console.log('1. 사료 영양소 테이블 생성...');

        await db.query(`
            -- 사료 제품 정보
            CREATE TABLE IF NOT EXISTS feed_products (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                brand VARCHAR(100),
                product_name VARCHAR(200) NOT NULL,
                protein_percent DECIMAL(5,2),
                fat_percent DECIMAL(5,2),
                fiber_percent DECIMAL(5,2),
                ash_percent DECIMAL(5,2),
                pellet_size_mm DECIMAL(4,2),
                price_per_kg DECIMAL(10,2),
                manufacturer VARCHAR(200),
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            );

            -- 아미노산 프로필 (핵심!)
            CREATE TABLE IF NOT EXISTS feed_amino_acids (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                feed_id UUID REFERENCES feed_products(id) ON DELETE CASCADE,
                
                -- 필수 아미노산 (% of protein)
                arginine DECIMAL(5,3),       -- 아르기닌: 면역력
                histidine DECIMAL(5,3),      -- 히스티딘: 백내장 예방 (권장 1.5%)
                isoleucine DECIMAL(5,3),     -- 이소류신
                leucine DECIMAL(5,3),        -- 류신
                lysine DECIMAL(5,3),         -- 리신: 검은꼬리 예방 (권장 5.0%)
                methionine DECIMAL(5,3),     -- 메티오닌: 백내장 예방 (권장 2.5%)
                phenylalanine DECIMAL(5,3),  -- 페닐알라닌
                threonine DECIMAL(5,3),      -- 트레오닌
                tryptophan DECIMAL(5,3),     -- 트립토판: 척추만곡 예방 (권장 0.3%)
                valine DECIMAL(5,3),         -- 발린
                
                -- 비타민
                vitamin_a_iu DECIMAL(10,2),
                vitamin_c_mg DECIMAL(8,2),   -- 면역력, 상처 치유
                vitamin_d_iu DECIMAL(10,2),
                vitamin_e_mg DECIMAL(8,2),   -- 항산화
                
                -- 미네랄
                calcium_percent DECIMAL(5,3),
                phosphorus_percent DECIMAL(5,3),
                selenium_mg DECIMAL(8,4),
                zinc_mg DECIMAL(8,2),
                iron_mg DECIMAL(8,2),
                
                UNIQUE(feed_id)
            );

            -- 급이 기록
            CREATE TABLE IF NOT EXISTS feeding_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tank_id UUID REFERENCES tanks(id) ON DELETE CASCADE,
                feed_id UUID REFERENCES feed_products(id),
                amount_kg DECIMAL(10,3) NOT NULL,
                feeding_time TIMESTAMPTZ DEFAULT NOW(),
                
                -- 급이 상세
                method VARCHAR(20) DEFAULT 'manual',  -- manual, auto, scheduled
                water_temp_at_feeding DECIMAL(4,1),
                notes TEXT,
                
                operator_id UUID REFERENCES users(id),
                created_at TIMESTAMPTZ DEFAULT NOW()
            );

            CREATE INDEX IF NOT EXISTS idx_feeding_logs_tank_time 
            ON feeding_logs (tank_id, feeding_time DESC);
        `);
        console.log('   ✅ 사료 테이블 생성 완료\n');

        // ============================================
        // 2. 질병 기록 테이블
        // ============================================
        console.log('2. 질병 기록 테이블 생성...');

        await db.query(`
            -- 질병 유형 ENUM
            DO $$ BEGIN
                CREATE TYPE disease_type_enum AS ENUM (
                    'LORDOSIS',      -- 척추만곡증
                    'CATARACT',      -- 백내장
                    'BLACK_TAIL',    -- 검은꼬리
                    'FIN_ROT',       -- 지느러미 부식
                    'HEMORRHAGE',    -- 출혈
                    'SKIN_ULCER',    -- 피부 궤양
                    'GILL_ROT',      -- 아가미 부패
                    'COLUMNARIS',    -- 활주세균증
                    'SAPROLEGNIA',   -- 물곰팡이병
                    'VIBRIOSIS',     -- 비브리오병
                    'OTHER'          -- 기타
                );
            EXCEPTION WHEN duplicate_object THEN null;
            END $$;

            -- 질병 기록
            CREATE TABLE IF NOT EXISTS disease_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tank_id UUID REFERENCES tanks(id) ON DELETE CASCADE,
                
                -- 질병 정보
                disease_type disease_type_enum NOT NULL,
                severity VARCHAR(20) DEFAULT 'moderate',  -- mild, moderate, severe
                
                -- 이환 현황
                affected_count INTEGER,       -- 발병 개체 수
                mortality_count INTEGER DEFAULT 0,  -- 폐사 수
                
                -- 증상 상세
                symptoms JSONB,
                /*
                {
                    "physical": ["척추 휘어짐", "체색 변화"],
                    "behavioral": ["유영 이상", "섭이 감소"],
                    "other": "추가 관찰 사항"
                }
                */
                
                photos TEXT[],  -- 사진 URL 배열
                
                -- 분석 결과 (자동 생성)
                suspected_causes JSONB,
                analysis_status VARCHAR(20) DEFAULT 'pending',
                /*
                {
                    "primary_cause": "트립토판 결핍",
                    "confidence": 0.85,
                    "related_data": {...},
                    "recommendations": [...]
                }
                */
                
                -- 처치 기록
                treatment_applied TEXT,
                treatment_result VARCHAR(20),  -- effective, partial, ineffective
                
                -- 메타데이터
                reported_by UUID REFERENCES users(id),
                reported_at TIMESTAMPTZ DEFAULT NOW(),
                resolved_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ DEFAULT NOW()
            );

            CREATE INDEX IF NOT EXISTS idx_disease_logs_tank 
            ON disease_logs (tank_id, reported_at DESC);
            
            CREATE INDEX IF NOT EXISTS idx_disease_logs_type 
            ON disease_logs (disease_type);
            
            CREATE INDEX IF NOT EXISTS idx_disease_logs_unresolved 
            ON disease_logs (resolved_at) WHERE resolved_at IS NULL;
        `);
        console.log('   ✅ 질병 기록 테이블 생성 완료\n');

        // ============================================
        // 3. 중금속 모니터링 테이블
        // ============================================
        console.log('3. 중금속 모니터링 테이블 생성...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS heavy_metal_readings (
                time TIMESTAMPTZ NOT NULL,
                tank_id UUID NOT NULL REFERENCES tanks(id),
                
                -- 중금속 농도 (μg/L)
                mercury_ug_L DECIMAL(8,4),     -- 수은: 위험 > 0.5
                cadmium_ug_L DECIMAL(8,4),    -- 카드뮴: 위험 > 1.0
                lead_ug_L DECIMAL(8,4),       -- 납: 위험 > 10.0
                arsenic_ug_L DECIMAL(8,4),    -- 비소: 위험 > 50.0
                copper_ug_L DECIMAL(8,4),     -- 구리: 위험 > 20.0
                zinc_ug_L DECIMAL(8,4),       -- 아연: 위험 > 100.0
                
                -- 검사 정보
                source VARCHAR(50) DEFAULT 'lab_test',  -- lab_test, field_sensor
                lab_name VARCHAR(100),
                tested_by UUID REFERENCES users(id),
                
                PRIMARY KEY (time, tank_id)
            );

            -- Hypertable 변환 (TimescaleDB)
            SELECT create_hypertable('heavy_metal_readings', 'time', 
                if_not_exists => TRUE,
                chunk_time_interval => INTERVAL '30 days'
            );
        `);
        console.log('   ✅ 중금속 테이블 생성 완료\n');

        // ============================================
        // 4. 센서 테이블 확장 (암모니아, 아질산 추가)
        // ============================================
        console.log('4. 센서 테이블 확장...');

        await db.query(`
            -- 기존 sensor_readings에 컬럼 추가
            ALTER TABLE sensor_readings 
            ADD COLUMN IF NOT EXISTS ammonia_mg_L DECIMAL(6,3),    -- 총 암모니아 질소 (TAN)
            ADD COLUMN IF NOT EXISTS nitrite_mg_L DECIMAL(6,3),    -- 아질산
            ADD COLUMN IF NOT EXISTS nitrate_mg_L DECIMAL(6,3),    -- 질산
            ADD COLUMN IF NOT EXISTS salinity_ppt DECIMAL(5,2),    -- 염도
            ADD COLUMN IF NOT EXISTS turbidity_ntu DECIMAL(8,2),   -- 탁도
            ADD COLUMN IF NOT EXISTS orp_mv DECIMAL(6,1);          -- 산화환원전위
        `);
        console.log('   ✅ 센서 테이블 확장 완료\n');

        // ============================================
        // 5. 질병 역추적 분석 함수
        // ============================================
        console.log('5. 질병 역추적 분석 함수 생성...');

        await db.query(`
            -- 척추만곡증 원인 분석
            CREATE OR REPLACE FUNCTION analyze_lordosis(p_disease_log_id UUID)
            RETURNS JSONB AS $$
            DECLARE
                v_result JSONB;
                v_tank_id UUID;
                v_reported_at TIMESTAMPTZ;
            BEGIN
                SELECT tank_id, reported_at INTO v_tank_id, v_reported_at
                FROM disease_logs WHERE id = p_disease_log_id;
                
                WITH feed_analysis AS (
                    SELECT 
                        AVG(faa.tryptophan) AS avg_tryptophan,
                        MIN(faa.tryptophan) AS min_tryptophan,
                        AVG(faa.vitamin_c_mg) AS avg_vitamin_c,
                        SUM(fl.amount_kg) AS total_feed_kg,
                        COUNT(DISTINCT fl.feed_id) AS feed_types_used
                    FROM feeding_logs fl
                    JOIN feed_amino_acids faa ON faa.feed_id = fl.feed_id
                    WHERE fl.tank_id = v_tank_id
                      AND fl.feeding_time BETWEEN v_reported_at - INTERVAL '30 days' AND v_reported_at
                ),
                heavy_metal_analysis AS (
                    SELECT 
                        COUNT(*) FILTER (WHERE mercury_ug_L > 0.5) AS mercury_spikes,
                        COUNT(*) FILTER (WHERE cadmium_ug_L > 1.0) AS cadmium_spikes,
                        MAX(mercury_ug_L) AS max_mercury,
                        MAX(cadmium_ug_L) AS max_cadmium
                    FROM heavy_metal_readings
                    WHERE tank_id = v_tank_id
                      AND time BETWEEN v_reported_at - INTERVAL '30 days' AND v_reported_at
                ),
                env_stress AS (
                    SELECT 
                        COUNT(*) FILTER (WHERE temperature < 15 OR temperature > 28) AS temp_stress_hours,
                        COUNT(*) FILTER (WHERE oxygen < 4.0) AS hypoxia_hours,
                        AVG(temperature) AS avg_temp,
                        MAX(temperature) - MIN(temperature) AS temp_range
                    FROM sensor_readings
                    WHERE tank_id = v_tank_id
                      AND time BETWEEN v_reported_at - INTERVAL '30 days' AND v_reported_at
                )
                SELECT jsonb_build_object(
                    'disease_type', 'LORDOSIS',
                    'analysis_period_days', 30,
                    'feed_analysis', jsonb_build_object(
                        'avg_tryptophan', fa.avg_tryptophan,
                        'min_tryptophan', fa.min_tryptophan,
                        'tryptophan_status', CASE 
                            WHEN fa.avg_tryptophan IS NULL THEN 'NO_DATA'
                            WHEN fa.avg_tryptophan < 0.3 THEN 'DEFICIENT'
                            WHEN fa.avg_tryptophan < 0.4 THEN 'MARGINAL'
                            ELSE 'ADEQUATE'
                        END,
                        'vitamin_c_status', CASE 
                            WHEN fa.avg_vitamin_c IS NULL THEN 'NO_DATA'
                            WHEN fa.avg_vitamin_c < 100 THEN 'DEFICIENT'
                            ELSE 'ADEQUATE'
                        END
                    ),
                    'heavy_metals', jsonb_build_object(
                        'mercury_spikes', COALESCE(hm.mercury_spikes, 0),
                        'cadmium_spikes', COALESCE(hm.cadmium_spikes, 0),
                        'max_mercury', hm.max_mercury,
                        'max_cadmium', hm.max_cadmium
                    ),
                    'environmental_stress', jsonb_build_object(
                        'temp_stress_hours', COALESCE(es.temp_stress_hours, 0),
                        'hypoxia_hours', COALESCE(es.hypoxia_hours, 0),
                        'temp_range', es.temp_range
                    ),
                    'primary_suspected_cause', CASE
                        WHEN fa.avg_tryptophan < 0.3 THEN '트립토판 결핍 (사료 교체 권장)'
                        WHEN hm.mercury_spikes > 0 THEN '수은 오염 (수질 정밀 검사 필요)'
                        WHEN hm.cadmium_spikes > 0 THEN '카드뮴 오염 (수질 정밀 검사 필요)'
                        WHEN es.temp_stress_hours > 48 THEN '온도 스트레스 (수온 관리 강화)'
                        WHEN es.hypoxia_hours > 24 THEN '만성 저산소 스트레스'
                        ELSE '추가 검사 필요'
                    END,
                    'recommendations', CASE
                        WHEN fa.avg_tryptophan < 0.3 THEN ARRAY[
                            '트립토판 0.4% 이상 함유 사료로 교체',
                            '비타민 C 보충제 투여',
                            '2주 후 재평가'
                        ]
                        WHEN hm.mercury_spikes > 0 THEN ARRAY[
                            '수질 정밀 분석 의뢰',
                            '유입수 오염원 조사',
                            '활성탄 여과 검토'
                        ]
                        ELSE ARRAY['전문가 상담 권장']
                    END
                ) INTO v_result
                FROM feed_analysis fa, heavy_metal_analysis hm, env_stress es;
                
                -- 결과 저장
                UPDATE disease_logs 
                SET suspected_causes = v_result, analysis_status = 'completed'
                WHERE id = p_disease_log_id;
                
                RETURN v_result;
            END;
            $$ LANGUAGE plpgsql;

            -- 백내장/검은꼬리 원인 분석
            CREATE OR REPLACE FUNCTION analyze_nutritional_deficiency(p_disease_log_id UUID)
            RETURNS JSONB AS $$
            DECLARE
                v_result JSONB;
                v_tank_id UUID;
                v_reported_at TIMESTAMPTZ;
                v_disease_type disease_type_enum;
            BEGIN
                SELECT tank_id, reported_at, disease_type 
                INTO v_tank_id, v_reported_at, v_disease_type
                FROM disease_logs WHERE id = p_disease_log_id;
                
                WITH nutrient_analysis AS (
                    SELECT 
                        AVG(faa.histidine) AS avg_histidine,
                        AVG(faa.lysine) AS avg_lysine,
                        AVG(faa.methionine) AS avg_methionine,
                        AVG(faa.vitamin_c_mg) AS avg_vitamin_c,
                        AVG(faa.zinc_mg) AS avg_zinc
                    FROM feeding_logs fl
                    JOIN feed_amino_acids faa ON faa.feed_id = fl.feed_id
                    WHERE fl.tank_id = v_tank_id
                      AND fl.feeding_time BETWEEN v_reported_at - INTERVAL '30 days' AND v_reported_at
                )
                SELECT jsonb_build_object(
                    'disease_type', v_disease_type::TEXT,
                    'nutrient_status', jsonb_build_object(
                        'histidine', jsonb_build_object(
                            'value', avg_histidine, 
                            'required', 1.5,
                            'deficient', COALESCE(avg_histidine < 1.5, true)
                        ),
                        'lysine', jsonb_build_object(
                            'value', avg_lysine,
                            'required', 5.0,
                            'deficient', COALESCE(avg_lysine < 5.0, true)
                        ),
                        'methionine', jsonb_build_object(
                            'value', avg_methionine,
                            'required', 2.5,
                            'deficient', COALESCE(avg_methionine < 2.5, true)
                        )
                    ),
                    'primary_suspected_cause', CASE v_disease_type
                        WHEN 'CATARACT' THEN
                            CASE 
                                WHEN avg_histidine < 1.5 THEN '히스티딘 결핍'
                                WHEN avg_methionine < 2.5 THEN '메티오닌 결핍'
                                WHEN avg_zinc < 30 THEN '아연 결핍'
                                ELSE '환경 스트레스 (자외선, 수온)'
                            END
                        WHEN 'BLACK_TAIL' THEN
                            CASE
                                WHEN avg_lysine < 5.0 THEN '리신 결핍'
                                WHEN avg_vitamin_c < 100 THEN '비타민 C 결핍'
                                ELSE '세균 감염 또는 아질산 독성'
                            END
                        ELSE '추가 분석 필요'
                    END,
                    'recommendations', CASE v_disease_type
                        WHEN 'CATARACT' THEN ARRAY[
                            '히스티딘/메티오닌 강화 사료 급이',
                            '직사광선 차단 (차광막 설치)',
                            '수온 급변 방지'
                        ]
                        WHEN 'BLACK_TAIL' THEN ARRAY[
                            '리신 강화 사료로 교체',
                            '아질산 농도 검사 및 환수',
                            '세균 감염 시 항생제 치료'
                        ]
                        ELSE ARRAY['전문가 상담']
                    END
                ) INTO v_result
                FROM nutrient_analysis;
                
                UPDATE disease_logs 
                SET suspected_causes = v_result, analysis_status = 'completed'
                WHERE id = p_disease_log_id;
                
                RETURN v_result;
            END;
            $$ LANGUAGE plpgsql;
        `);
        console.log('   ✅ 분석 함수 생성 완료\n');

        // ============================================
        // 6. 예측형 DO 제어 함수
        // ============================================
        console.log('6. 예측형 DO 제어 함수 생성...');

        await db.query(`
            -- DO 하강 기울기 분석
            CREATE OR REPLACE FUNCTION check_do_trend(p_tank_id UUID)
            RETURNS TABLE (
                current_do DECIMAL,
                slope_per_minute DECIMAL,
                predicted_critical_minutes INTEGER,
                action_required BOOLEAN,
                action_type VARCHAR
            ) AS $$
            BEGIN
                RETURN QUERY
                WITH recent_readings AS (
                    SELECT 
                        time,
                        oxygen,
                        LAG(oxygen) OVER (ORDER BY time) AS prev_oxygen,
                        EXTRACT(EPOCH FROM (time - LAG(time) OVER (ORDER BY time))) / 60.0 AS minutes_diff
                    FROM sensor_readings
                    WHERE tank_id = p_tank_id
                      AND time > NOW() - INTERVAL '1 hour'
                      AND oxygen IS NOT NULL
                    ORDER BY time DESC
                    LIMIT 60
                ),
                slope_calc AS (
                    SELECT 
                        (SELECT oxygen FROM recent_readings ORDER BY time DESC LIMIT 1) AS latest_do,
                        AVG((oxygen - prev_oxygen) / NULLIF(minutes_diff, 0)) AS avg_slope
                    FROM recent_readings
                    WHERE prev_oxygen IS NOT NULL AND minutes_diff > 0
                )
                SELECT 
                    sc.latest_do::DECIMAL,
                    ROUND(sc.avg_slope::DECIMAL, 4),
                    CASE 
                        WHEN sc.avg_slope < 0 
                        THEN GREATEST(1, ((sc.latest_do - 4.0) / ABS(sc.avg_slope))::INTEGER)
                        ELSE NULL
                    END,
                    (sc.avg_slope < -0.05 AND sc.latest_do < 7.0)::BOOLEAN,
                    CASE 
                        WHEN sc.avg_slope < -0.1 THEN 'EMERGENCY'
                        WHEN sc.avg_slope < -0.05 AND sc.latest_do < 7.0 THEN 'PREVENTIVE'
                        WHEN sc.avg_slope < -0.03 THEN 'MONITORING'
                        ELSE 'NORMAL'
                    END::VARCHAR
                FROM slope_calc sc;
            END;
            $$ LANGUAGE plpgsql;
        `);
        console.log('   ✅ DO 예측 함수 생성 완료\n');

        // ============================================
        // 7. 동적 독성 임계값 함수
        // ============================================
        console.log('7. 동적 독성 임계값 함수 생성...');

        await db.query(`
            -- pH-암모니아 연동 동적 임계값 계산
            CREATE OR REPLACE FUNCTION calculate_dynamic_ammonia_threshold(
                p_ph DECIMAL,
                p_temperature DECIMAL
            )
            RETURNS TABLE (
                tan_threshold DECIMAL,
                nh3_fraction DECIMAL,
                warning_level DECIMAL,
                critical_level DECIMAL,
                message TEXT
            ) AS $$
            DECLARE
                v_pka DECIMAL;
                v_nh3_fraction DECIMAL;
                v_base_threshold DECIMAL := 2.0;  -- 기본 TAN 임계값 (mg/L)
                v_dynamic_threshold DECIMAL;
            BEGIN
                -- pKa 계산 (온도 보정)
                v_pka := 0.09018 + (2729.92 / (p_temperature + 273.15));
                
                -- 비이온화 암모니아 비율
                v_nh3_fraction := 1.0 / (1.0 + POWER(10, v_pka - p_ph));
                
                -- pH 7.0 기준 로그 스케일 조정
                v_dynamic_threshold := v_base_threshold * POWER(10, -(p_ph - 7.0));
                v_dynamic_threshold := GREATEST(v_dynamic_threshold, 0.1);  -- 최소 0.1 mg/L
                
                RETURN QUERY SELECT
                    ROUND(v_dynamic_threshold, 3),
                    ROUND(v_nh3_fraction, 4),
                    ROUND(v_dynamic_threshold * 0.7, 3),
                    ROUND(v_dynamic_threshold * 0.5, 3),
                    CASE 
                        WHEN p_ph >= 8.5 THEN '⚠️ 고 pH: 암모니아 독성 10배 이상 증가!'
                        WHEN p_ph >= 8.0 THEN '주의: pH 상승으로 암모니아 독성 증가'
                        ELSE '정상 범위'
                    END::TEXT;
            END;
            $$ LANGUAGE plpgsql;

            -- 아질산-염도 보호 수준 계산
            CREATE OR REPLACE FUNCTION calculate_nitrite_protection(
                p_nitrite_mg_L DECIMAL,
                p_salinity_ppt DECIMAL
            )
            RETURNS TABLE (
                protection_level DECIMAL,
                cl_to_no2_ratio DECIMAL,
                recommended_action VARCHAR,
                target_salinity DECIMAL,
                message TEXT
            ) AS $$
            DECLARE
                v_chloride_mg_L DECIMAL;
                v_ratio DECIMAL;
                v_protection DECIMAL;
            BEGIN
                -- 염소 이온 농도 추정
                v_chloride_mg_L := p_salinity_ppt * (19000.0 / 35.0);
                v_ratio := v_chloride_mg_L / NULLIF(p_nitrite_mg_L, 0);
                v_protection := LEAST(COALESCE(v_ratio / 6.0, 0), 1.0);
                
                RETURN QUERY SELECT
                    ROUND(v_protection, 2),
                    ROUND(v_ratio, 1),
                    CASE 
                        WHEN p_nitrite_mg_L > 1.0 AND v_protection < 0.3 THEN 'URGENT_SALT'
                        WHEN p_nitrite_mg_L > 0.5 AND v_protection < 0.5 THEN 'ADD_SALT'
                        WHEN p_nitrite_mg_L > 0.5 AND v_protection < 0.8 THEN 'MONITOR'
                        ELSE 'NONE'
                    END::VARCHAR,
                    CASE 
                        WHEN p_nitrite_mg_L > 0.5 AND v_protection < 0.5 
                        THEN ROUND(p_salinity_ppt + 2.0, 1)
                        ELSE NULL
                    END,
                    CASE 
                        WHEN p_nitrite_mg_L > 1.0 AND v_protection < 0.3 
                        THEN '🚨 긴급: 아질산 독성 위험! 즉시 염도 상향 필요'
                        WHEN p_nitrite_mg_L > 0.5 AND v_protection < 0.5 
                        THEN '⚠️ 주의: 염도 ' || ROUND(p_salinity_ppt + 2.0, 1) || 'ppt로 상향 권장'
                        ELSE '정상'
                    END::TEXT;
            END;
            $$ LANGUAGE plpgsql;
        `);
        console.log('   ✅ 동적 독성 함수 생성 완료\n');

        console.log('🎉 모든 마이그레이션 완료!\n');

    } catch (error) {
        console.error('❌ 마이그레이션 오류:', error);
        throw error;
    } finally {
        await db.disconnect();
    }
}

// 실행
if (require.main === module) {
    migrateAdvanced().catch(console.error);
}

module.exports = { migrateAdvanced };
