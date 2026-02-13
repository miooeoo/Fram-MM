-- =============================================
-- FramMM Supabase 테이블 생성 SQL
-- Supabase 대시보드 → SQL Editor에서 실행하세요
-- =============================================

-- 1. 센서 데이터 테이블
CREATE TABLE IF NOT EXISTS sensor_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tank_id TEXT NOT NULL,
  temperature FLOAT,
  ph FLOAT,
  dissolved_oxygen FLOAT,
  turbidity FLOAT,
  ammonia FLOAT,
  recorded_at TIMESTAMPTZ DEFAULT now()
);

-- 2. 기기 테이블
CREATE TABLE IF NOT EXISTS devices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tank_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'pump',
  status TEXT DEFAULT 'off',
  is_auto BOOLEAN DEFAULT false,
  last_action TEXT,
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. 기기 작동 로그 테이블
CREATE TABLE IF NOT EXISTS device_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
  tank_id TEXT,
  device_name TEXT,
  action TEXT NOT NULL,
  performed_by TEXT DEFAULT 'user',
  performed_at TIMESTAMPTZ DEFAULT now()
);

-- 4. 경보/알림 테이블
CREATE TABLE IF NOT EXISTS alerts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tank_id TEXT,
  type TEXT NOT NULL,
  severity TEXT DEFAULT 'warning',
  message TEXT NOT NULL,
  value FLOAT,
  threshold FLOAT,
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. 사료 제품 테이블
CREATE TABLE IF NOT EXISTS feed_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT,
  barcode TEXT,
  protein FLOAT,
  fat FLOAT,
  fiber FLOAT,
  ash FLOAT,
  moisture FLOAT,
  calcium FLOAT,
  phosphorus FLOAT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. 질병 분석 테이블
CREATE TABLE IF NOT EXISTS disease_analyses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tank_id TEXT NOT NULL,
  disease_type TEXT NOT NULL,
  severity TEXT DEFAULT 'low',
  affected_count INT DEFAULT 0,
  symptoms JSONB,
  photos TEXT[],
  treatment_applied TEXT,
  treatment_result TEXT,
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. 사용자 설정 테이블
CREATE TABLE IF NOT EXISTS settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT DEFAULT 'default',
  farm_name TEXT DEFAULT '물오름팜',
  notification_enabled BOOLEAN DEFAULT true,
  temp_alert_min FLOAT DEFAULT 20.0,
  temp_alert_max FLOAT DEFAULT 28.0,
  ph_alert_min FLOAT DEFAULT 6.5,
  ph_alert_max FLOAT DEFAULT 8.0,
  do_alert_min FLOAT DEFAULT 5.0,
  theme TEXT DEFAULT 'dark',
  language TEXT DEFAULT 'ko',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- Row Level Security (RLS) 정책
-- 모든 테이블에 대해 anon 키로 CRUD 허용
-- =============================================

ALTER TABLE sensor_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sensor_data_all" ON sensor_data FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "devices_all" ON devices FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE device_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "device_logs_all" ON device_logs FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alerts_all" ON alerts FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE feed_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feed_products_all" ON feed_products FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE disease_analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "disease_analyses_all" ON disease_analyses FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "settings_all" ON settings FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- 초기 데이터 삽입 (기본 기기 및 설정)
-- =============================================

-- 수조별 기본 기기 추가
INSERT INTO devices (tank_id, name, type, status) VALUES
  ('1', '산소공급기', 'aerator', 'on'),
  ('1', '히터', 'heater', 'on'),
  ('1', '순환펌프', 'pump', 'on'),
  ('1', '조명', 'light', 'off'),
  ('2', '산소공급기', 'aerator', 'on'),
  ('2', '히터', 'heater', 'off'),
  ('2', '순환펌프', 'pump', 'on'),
  ('2', '조명', 'light', 'off'),
  ('3', '산소공급기', 'aerator', 'on'),
  ('3', '히터', 'heater', 'on'),
  ('3', '순환펌프', 'pump', 'on'),
  ('3', '조명', 'light', 'off');

-- 기본 설정 추가
INSERT INTO settings (user_id, farm_name) VALUES ('default', '물오름팜');

-- 초기 센서 데이터 (현재 시점)
INSERT INTO sensor_data (tank_id, temperature, ph, dissolved_oxygen, turbidity) VALUES
  ('1', 24.5, 7.2, 6.8, 15.0),
  ('2', 22.1, 7.0, 7.1, 12.0),
  ('3', 25.0, 7.1, 3.2, 18.0);

SELECT '✅ 모든 테이블이 성공적으로 생성되었습니다!' AS result;
