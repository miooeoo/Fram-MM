/**
 * WebSocket 서비스 - 실시간 데이터 스트리밍
 * 
 * 앱에서 실시간으로 센서 데이터와 기기 상태를 받아보기 위해 사용합니다.
 * HTTP 폴링 대신 WebSocket을 사용하면 지연 시간이 줄어들고 네트워크 효율이 높아집니다.
 * 
 * 클라이언트 연결 예시:
 * const ws = new WebSocket('ws://localhost:3000?token=JWT_TOKEN');
 * 
 * 메시지 타입:
 * - subscribe: 특정 이벤트 구독
 * - unsubscribe: 구독 해제
 * - command: 기기 제어 명령
 */

const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

let wss = null;
const clients = new Map();  // 연결된 클라이언트 저장
const subscriptions = new Map();  // 구독 정보 저장

module.exports = {
    /**
     * WebSocket 서버 초기화
     */
    initialize(server) {
        wss = new WebSocket.Server({
            server,
            path: '/ws'  // ws://localhost:3000/ws
        });

        wss.on('connection', (ws, req) => {
            // URL에서 토큰 추출
            const url = new URL(req.url, 'http://localhost');
            const token = url.searchParams.get('token');

            // 인증 (선택사항 - 개발 시에는 스킵 가능)
            let user = null;
            if (token) {
                try {
                    user = jwt.verify(token, process.env.JWT_SECRET);
                } catch (e) {
                    console.log('WebSocket 인증 실패 (게스트 모드로 연결)');
                }
            }

            // 클라이언트 ID 생성
            const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // 클라이언트 정보 저장
            clients.set(clientId, {
                ws,
                user,
                subscriptions: new Set(),
                connectedAt: new Date()
            });

            console.log(`🔌 WebSocket 클라이언트 연결: ${clientId}`);

            // 연결 성공 메시지
            ws.send(JSON.stringify({
                type: 'connected',
                clientId,
                timestamp: new Date().toISOString()
            }));

            // 메시지 처리
            ws.on('message', (message) => {
                try {
                    const data = JSON.parse(message);
                    this.handleMessage(clientId, data);
                } catch (error) {
                    console.error('WebSocket 메시지 파싱 에러:', error);
                }
            });

            // 연결 종료
            ws.on('close', () => {
                console.log(`🔌 WebSocket 클라이언트 연결 해제: ${clientId}`);

                // 구독 정리
                const client = clients.get(clientId);
                if (client) {
                    client.subscriptions.forEach(topic => {
                        const subs = subscriptions.get(topic);
                        if (subs) {
                            subs.delete(clientId);
                        }
                    });
                }

                clients.delete(clientId);
            });

            // 에러 처리
            ws.on('error', (error) => {
                console.error(`WebSocket 에러 [${clientId}]:`, error);
            });

            // 핑/퐁 (연결 유지)
            ws.isAlive = true;
            ws.on('pong', () => {
                ws.isAlive = true;
            });
        });

        // 30초마다 연결 상태 확인
        setInterval(() => {
            wss.clients.forEach((ws) => {
                if (ws.isAlive === false) {
                    return ws.terminate();
                }
                ws.isAlive = false;
                ws.ping();
            });
        }, 30000);

        console.log('✅ WebSocket 서버 초기화됨');
    },

    /**
     * 클라이언트 메시지 처리
     */
    handleMessage(clientId, data) {
        const client = clients.get(clientId);
        if (!client) return;

        switch (data.type) {
            case 'subscribe':
                // 토픽 구독
                // 예: { type: 'subscribe', topics: ['sensors:tank_01', 'devices:tank_01'] }
                if (Array.isArray(data.topics)) {
                    data.topics.forEach(topic => {
                        client.subscriptions.add(topic);

                        if (!subscriptions.has(topic)) {
                            subscriptions.set(topic, new Set());
                        }
                        subscriptions.get(topic).add(clientId);

                        console.log(`📥 구독: ${clientId} -> ${topic}`);
                    });
                }
                break;

            case 'unsubscribe':
                // 구독 해제
                if (Array.isArray(data.topics)) {
                    data.topics.forEach(topic => {
                        client.subscriptions.delete(topic);
                        const subs = subscriptions.get(topic);
                        if (subs) {
                            subs.delete(clientId);
                        }
                    });
                }
                break;

            case 'ping':
                // 핑 응답
                client.ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
                break;

            default:
                console.log(`알 수 없는 메시지 타입: ${data.type}`);
        }
    },

    /**
     * 특정 토픽 구독자에게 메시지 브로드캐스트
     * 
     * @param {string} topic - 토픽 (예: 'sensors:tank_01')
     * @param {Object} data - 전송할 데이터
     */
    broadcast(topic, data) {
        const subs = subscriptions.get(topic);
        if (!subs || subs.size === 0) return;

        const message = JSON.stringify({
            type: 'data',
            topic,
            data,
            timestamp: new Date().toISOString()
        });

        subs.forEach(clientId => {
            const client = clients.get(clientId);
            if (client && client.ws.readyState === WebSocket.OPEN) {
                client.ws.send(message);
            }
        });
    },

    /**
     * 모든 클라이언트에게 메시지 전송
     */
    broadcastAll(data) {
        const message = JSON.stringify({
            type: 'broadcast',
            data,
            timestamp: new Date().toISOString()
        });

        clients.forEach(client => {
            if (client.ws.readyState === WebSocket.OPEN) {
                client.ws.send(message);
            }
        });
    },

    /**
     * 특정 클라이언트에게 메시지 전송
     */
    sendTo(clientId, data) {
        const client = clients.get(clientId);
        if (client && client.ws.readyState === WebSocket.OPEN) {
            client.ws.send(JSON.stringify(data));
        }
    },

    /**
     * 연결된 클라이언트 수
     */
    getClientCount() {
        return clients.size;
    },

    /**
     * 서버 인스턴스 반환
     */
    getServer() {
        return wss;
    }
};
