const express = require('express');
const router = express.Router();
const businessService = require('../services/businessService');
const bestPracticeService = require('../services/bestPracticeService'); // 나중에 구현

// 실시간 ROI 조회
router.get('/roi/:tankId', async (req, res) => {
    try {
        const { tankId } = req.params;
        const roiData = await businessService.calculateROI(tankId);
        res.json({ success: true, data: roiData });
    } catch (error) {
        console.error('ROI 조회 실패:', error);
        res.status(500).json({ success: false, error: 'ROI 조회 중 오류가 발생했습니다.' });
    }
});

// 경영 설정 조회
router.get('/config', async (req, res) => {
    try {
        const config = await businessService.getConfig();
        res.json({ success: true, config });
    } catch (error) {
        res.status(500).json({ success: false, error: '설정 조회 실패' });
    }
});

// 경영 설정 업데이트 (단가 변경 등)
router.post('/config', async (req, res) => {
    try {
        const { key, value } = req.body;
        const result = await businessService.updateConfig(key, value);
        res.json({ success: true, result });
    } catch (error) {
        res.status(500).json({ success: false, error: '설정 업데이트 실패' });
    }
});

// 월간 리포트 생성 (수동 트리거)
router.post('/generate/monthly/:tankId', async (req, res) => {
    try {
        const { tankId } = req.params;
        const report = await businessService.generateMonthlyReport(tankId);
        res.json({ success: true, report });
    } catch (error) {
        console.error('리포트 생성 실패:', error);
        res.status(500).json({ success: false, error: '리포트 생성 실패' });
    }
});

// Best Practice 패턴 추출 (데이터 자산화)
router.post('/best-practice/extract/:tankId', async (req, res) => {
    try {
        const { tankId } = req.params;
        // 최근 30일 데이터 추출 (옵션 가능)
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);

        const pattern = await bestPracticeService.saveBestPractice(tankId, startDate, endDate, '최근 30일 우수 성장 패턴');
        res.json({ success: true, pattern });
    } catch (error) {
        console.error('Best Practice 추출 실패:', error);
        res.status(500).json({ success: false, error: '패턴 추출 실패' });
    }
});

module.exports = router;
