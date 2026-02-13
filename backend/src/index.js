/**
 * 물오름팜 백엔드 서버 - 메인 엔트리 포인트
 * 
 * 이 서버는 다음 기능을 제공합니다:
 * 1. REST API - 앱과의 통신
 * 2. MQTT 클라이언트 - 센서 데이터 수신 및 기기 제어
 * 3. WebSocket - 실시간 데이터 스트리밍
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');

// 모듈 임포트
const database = require('./database/connection');
const mqttService = require('./services/mqttService');
const websocketService = require('./services/websocketService');

// 라우터 임포트
const authRoutes = require('./routes/auth');
const tanksRoutes = require('./routes/tanks');
const sensorsRoutes = require('./routes/sensors');
const devicesRoutes = require('./routes/devices');
const alertsRoutes = require('./routes/alerts');
const feedRoutes = require('./routes/feed');
const diseaseRoutes = require('./routes/disease');
const reportsRoutes = require('./routes/reports');

// BFT 수질 제어 서비스
const bftService = require('./services/bftWaterQualityService');

const app = express();
const server = http.createServer(app);

// ============================================
// 미들웨어 설정
// ============================================

// 보안 헤더
app.use(helmet());

// CORS 설정
app.use(cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true
}));

// 요청 로깅
app.use(morgan('dev'));

// JSON 파싱
app.use(express.json());

// ============================================
// API 라우트
// ============================================

// 헬스 체크
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// API 라우트 등록
app.use('/api/auth', authRoutes);
app.use('/api/tanks', tanksRoutes);
app.use('/api/sensors', sensorsRoutes);
app.use('/api/devices', devicesRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/disease', diseaseRoutes);
app.use('/api/reports', reportsRoutes);

// 404 핸들러
app.use((req, res) => {
    res.status(404).json({ error: 'Not Found' });
});

// 에러 핸들러
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error'
    });
});

// ============================================
// 서버 시작
// ============================================

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // 1. 데이터베이스 연결
        console.log('📦 데이터베이스 연결 중...');
        await database.connect();
        console.log('✅ 데이터베이스 연결 성공');

        // 2. MQTT 브로커 연결
        console.log('📡 MQTT 브로커 연결 중...');
        await mqttService.connect();
        console.log('✅ MQTT 브로커 연결 성공');

        // 3. WebSocket 서버 시작
        console.log('🔌 WebSocket 서버 시작 중...');
        websocketService.initialize(server);
        console.log('✅ WebSocket 서버 시작 성공');

        // 4. BFT 수질 제어 서비스 시작
        console.log('🌊 BFT 수질 제어 서비스 시작 중...');
        bftService.startBFTControl();
        console.log('✅ BFT 수질 제어 서비스 시작 성공');

        // 5. HTTP 서버 시작
        server.listen(PORT, () => {
            console.log('');
            console.log('🐟 ═══════════════════════════════════════');
            console.log('   물오름팜 백엔드 서버');
            console.log('═══════════════════════════════════════');
            console.log(`   🌐 HTTP:      http://localhost:${PORT}`);
            console.log(`   🔌 WebSocket: ws://localhost:${PORT}`);
            console.log(`   📡 MQTT:      ${process.env.MQTT_BROKER_URL}`);
            console.log('═══════════════════════════════════════');
            console.log('');
        });

    } catch (error) {
        console.error('❌ 서버 시작 실패:', error);
        process.exit(1);
    }
}

// 종료 처리
process.on('SIGTERM', async () => {
    console.log('서버 종료 중...');
    await database.disconnect();
    mqttService.disconnect();
    server.close();
    process.exit(0);
});

startServer();
