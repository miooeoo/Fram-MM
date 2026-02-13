/**
 * 사료 관리 API 라우트
 * 
 * 엔드포인트:
 * - POST /api/feed/barcode/:code    - 바코드로 사료 조회
 * - POST /api/feed/analyze          - 시험성적서 이미지 AI 분석
 * - POST /api/feed/register         - 사료 수동 등록
 * - POST /api/feed/feeding          - 급이 기록
 * - GET  /api/feed/products         - 등록된 사료 목록
 * - GET  /api/feed/:tankId/history  - 급이 이력
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database/connection');
const feedAnalysisService = require('../services/feedAnalysisService');

// 이미지 업로드 설정
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../../uploads/feed-certificates');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'cert-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 },  // 10MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            cb(null, true);
        } else {
            cb(new Error('이미지 파일만 업로드 가능합니다 (jpg, png, webp)'));
        }
    }
});

/**
 * POST /api/feed/barcode/:code
 * 바코드로 사료 정보 조회
 */
router.post('/barcode/:code', async (req, res, next) => {
    try {
        const { code } = req.params;
        const result = await feedAnalysisService.lookupFeedByBarcode(code);

        if (result.found) {
            // 영양소 결핍 분석 추가
            const deficiencyAnalysis = feedAnalysisService.analyzeNutrientDeficiency(
                result.data.aminoAcids
            );
            result.deficiencyAnalysis = deficiencyAnalysis;
        }

        res.json(result);

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/feed/analyze
 * 시험성적서 이미지 AI 분석
 */
router.post('/analyze', upload.single('certificate'), async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '시험성적서 이미지를 업로드해주세요' });
        }

        console.log(`📄 시험성적서 분석 시작: ${req.file.filename}`);

        // AI OCR 분석
        const analysisResult = await feedAnalysisService.analyzeFeedCertificate(req.file.path);

        if (!analysisResult.success) {
            return res.status(422).json({
                error: '이미지 분석 실패',
                details: analysisResult.error
            });
        }

        // 영양소 결핍 분석
        const deficiencyAnalysis = feedAnalysisService.analyzeNutrientDeficiency(
            analysisResult.data.amino_acids || {}
        );

        res.json({
            success: true,
            message: 'AI 분석 완료',
            data: analysisResult.data,
            deficiencyAnalysis: deficiencyAnalysis,
            imagePath: req.file.path,
            nextStep: '분석 결과가 정확한지 확인 후 /api/feed/register로 등록해주세요'
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/feed/register
 * 사료 정보 등록 (AI 분석 결과 저장 또는 수동 입력)
 */
router.post('/register', async (req, res, next) => {
    try {
        const { analysisData, barcode } = req.body;

        if (!analysisData || !analysisData.product_info) {
            return res.status(400).json({ error: '사료 정보가 필요합니다' });
        }

        const saved = await feedAnalysisService.saveFeedFromAnalysis(analysisData, barcode);

        res.status(201).json({
            success: true,
            message: '사료 등록 완료',
            feedId: saved.feedId,
            productName: saved.productName,
            brand: saved.brand
        });

    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/feed/feeding
 * 급이 기록
 */
router.post('/feeding', async (req, res, next) => {
    try {
        const { tankId, feedId, amountKg, method, notes } = req.body;

        if (!tankId || !feedId || !amountKg) {
            return res.status(400).json({ error: '수조ID, 사료ID, 급이량은 필수입니다' });
        }

        // 현재 수온 조회
        const tempResult = await db.query(`
            SELECT temperature FROM sensor_readings 
            WHERE tank_id = $1 ORDER BY time DESC LIMIT 1
        `, [tankId]);
        const waterTemp = tempResult.rows[0]?.temperature || null;

        // 급이 기록 저장
        const result = await db.query(`
            INSERT INTO feeding_logs (tank_id, feed_id, amount_kg, method, water_temp_at_feeding, notes)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [tankId, feedId, amountKg, method || 'manual', waterTemp, notes]);

        res.status(201).json({
            success: true,
            feeding: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/feed/products
 * 등록된 사료 목록
 */
router.get('/products', async (req, res, next) => {
    try {
        const result = await db.query(`
            SELECT 
                fp.*,
                faa.tryptophan, faa.lysine, faa.histidine, faa.methionine
            FROM feed_products fp
            LEFT JOIN feed_amino_acids faa ON faa.feed_id = fp.id
            ORDER BY fp.created_at DESC
        `);

        res.json({ products: result.rows });

    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/feed/:tankId/history
 * 수조별 급이 이력
 */
router.get('/:tankId/history', async (req, res, next) => {
    try {
        const { tankId } = req.params;
        const { days = 30 } = req.query;

        const result = await db.query(`
            SELECT 
                fl.*,
                fp.product_name,
                fp.brand,
                fp.protein_percent
            FROM feeding_logs fl
            JOIN feed_products fp ON fp.id = fl.feed_id
            WHERE fl.tank_id = $1
              AND fl.feeding_time > NOW() - INTERVAL '1 day' * $2
            ORDER BY fl.feeding_time DESC
        `, [tankId, parseInt(days)]);

        // FCR 계산을 위한 총 급이량
        const totalFeed = result.rows.reduce((sum, row) => sum + parseFloat(row.amount_kg), 0);

        res.json({
            tankId,
            period: `${days}일`,
            totalFeedKg: totalFeed,
            feedingCount: result.rows.length,
            history: result.rows
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
