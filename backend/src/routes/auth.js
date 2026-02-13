/**
 * 인증 API 라우트
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/connection');

/**
 * POST /api/auth/register
 * 회원가입
 */
router.post('/register', async (req, res, next) => {
    try {
        const { email, password, name, phone } = req.body;

        // 이메일 중복 확인
        const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: '이미 등록된 이메일입니다' });
        }

        // 비밀번호 해시
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // 사용자 생성
        const result = await db.query(`
            INSERT INTO users (email, password_hash, name, phone)
            VALUES ($1, $2, $3, $4)
            RETURNING id, email, name, role, phone, created_at
        `, [email, passwordHash, name, phone]);

        const user = result.rows[0];

        // JWT 토큰 생성
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.status(201).json({
            user,
            token
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/auth/login
 * 로그인
 */
router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // 사용자 조회
        const result = await db.query(`
            SELECT id, email, password_hash, name, role, phone
            FROM users WHERE email = $1
        `, [email]);

        if (result.rows.length === 0) {
            return res.status(401).json({ error: '이메일 또는 비밀번호가 잘못되었습니다' });
        }

        const user = result.rows[0];

        // 비밀번호 확인
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: '이메일 또는 비밀번호가 잘못되었습니다' });
        }

        // JWT 토큰 생성
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        // 비밀번호 해시 제거
        delete user.password_hash;

        res.json({
            user,
            token
        });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/auth/me
 * 현재 사용자 정보
 */
router.get('/me', async (req, res, next) => {
    try {
        // Authorization 헤더에서 토큰 추출
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: '인증이 필요합니다' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const result = await db.query(`
            SELECT id, email, name, role, phone, created_at
            FROM users WHERE id = $1
        `, [decoded.userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: '사용자를 찾을 수 없습니다' });
        }

        res.json({ user: result.rows[0] });

    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: '유효하지 않은 토큰입니다' });
        }
        next(error);
    }
});

module.exports = router;
