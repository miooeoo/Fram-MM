/**
 * PostgreSQL + TimescaleDB 데이터베이스 연결
 * 
 * TimescaleDB는 시계열 데이터에 최적화된 PostgreSQL 확장입니다.
 * 센서 데이터와 같이 시간 기반 데이터를 효율적으로 저장하고 조회할 수 있습니다.
 */

const { Pool } = require('pg');

// 연결 풀 생성
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'muloream_farm',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,

    // 연결 풀 설정
    max: 20,                    // 최대 연결 수
    idleTimeoutMillis: 30000,   // 유휴 연결 타임아웃
    connectionTimeoutMillis: 2000, // 연결 타임아웃
});

// 연결 에러 핸들링
pool.on('error', (err) => {
    console.error('데이터베이스 연결 에러:', err);
});

module.exports = {
    /**
     * 데이터베이스 연결 테스트
     */
    async connect() {
        const client = await pool.connect();
        try {
            const result = await client.query('SELECT NOW()');
            console.log('DB 연결 시간:', result.rows[0].now);
            return true;
        } finally {
            client.release();
        }
    },

    /**
     * 쿼리 실행
     * @param {string} text - SQL 쿼리
     * @param {Array} params - 파라미터
     */
    async query(text, params) {
        const start = Date.now();
        const result = await pool.query(text, params);
        const duration = Date.now() - start;

        if (process.env.NODE_ENV === 'development') {
            console.log('쿼리 실행:', { text: text.substring(0, 50), duration: `${duration}ms`, rows: result.rowCount });
        }

        return result;
    },

    /**
     * 트랜잭션 실행
     * @param {Function} callback - 트랜잭션 내에서 실행할 함수
     */
    async transaction(callback) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    },

    /**
     * 연결 종료
     */
    async disconnect() {
        await pool.end();
    },

    // 풀 직접 접근 (고급 사용)
    pool
};
