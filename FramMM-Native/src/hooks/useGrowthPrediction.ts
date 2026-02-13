import { useState, useEffect } from 'react';
import { parseNumber } from '../utils/numberUtils';

export const useGrowthPrediction = () => {
    // Farm Settings State
    const [stockingCount, setStockingCount] = useState('100,000');
    const [targetWeight, setTargetWeight] = useState('15');
    const [manualFcr, setManualFcr] = useState('3.25');

    // Daily Record State
    const [feedAmount, setFeedAmount] = useState('');
    const [avgWeight, setAvgWeight] = useState('');
    const [prevWeight, setPrevWeight] = useState('');

    // Calculation Results
    const [showInsight, setShowInsight] = useState(false);
    const [daysRemaining, setDaysRemaining] = useState(0);
    const [growthRate, setGrowthRate] = useState(0);
    const [confidence, setConfidence] = useState(0);
    const [predictionText, setPredictionText] = useState('');
    const [calculatedFcr, setCalculatedFcr] = useState<number | null>(null);

    // Helper: Determine if FCR is auto-calculated or manual
    const activeFcr = calculatedFcr ?? parseNumber(manualFcr);

    useEffect(() => {
        const stock = parseNumber(stockingCount);
        const target = parseNumber(targetWeight);
        const feed = parseNumber(feedAmount);
        const weight = parseNumber(avgWeight);
        const prev = parseNumber(prevWeight);
        let currentFcr = parseNumber(manualFcr);

        // Basic Validation
        if (isNaN(stock) || isNaN(target) || isNaN(feed) || isNaN(weight) ||
            stock <= 0 || target <= 0 || feed <= 0 || weight <= 0) {
            setShowInsight(false);
            setCalculatedFcr(null);
            return;
        }

        // --- Logic 1: Auto-Calculate FCR ---
        let isAutoFcr = false;
        if (!isNaN(prev) && prev > 0 && weight > prev) {
            const gainPerFishG = weight - prev;
            // Total Gain (kg) = (Gain per fish (g) * Stock) / 1000
            const totalGainKg = (gainPerFishG * stock) / 1000;

            if (totalGainKg > 0) {
                const autoFcr = feed / totalGainKg;
                if (isFinite(autoFcr) && autoFcr > 0) {
                    currentFcr = parseFloat(autoFcr.toFixed(2));
                    setCalculatedFcr(currentFcr);
                    isAutoFcr = true;
                }
            }
        } else {
            setCalculatedFcr(null);
        }

        if (isNaN(currentFcr) || currentFcr <= 0) {
            currentFcr = 3.25; // Fallback
        }

        // --- Logic 2: Predict Days Remaining ---
        // 1. Total Daily Growth (kg) = Feed / FCR
        const totalGrowthKg = feed / currentFcr;

        // 2. Individual Daily Growth (g) = (Total Growth kg * 1000) / Stock
        const individualGrowthG = (totalGrowthKg * 1000) / stock;

        // 3. Remaining Weight (g)
        const remainingWeightG = target - weight;

        // 4. Days Remaining
        let days = 0;
        if (individualGrowthG > 0) {
            days = remainingWeightG / individualGrowthG;
        }
        if (remainingWeightG <= 0) days = 0;

        const calcDays = Math.max(0, Math.ceil(days));

        // Growth Rate (Visual only)
        const rate = Math.floor((individualGrowthG * 100));

        setDaysRemaining(calcDays);
        setGrowthRate(rate);
        setConfidence(isAutoFcr ? 99 : 90);
        setShowInsight(true);

        // Dynamic Text
        if (remainingWeightG <= 0) {
            setPredictionText(`목표(${target.toLocaleString()}g) 달성 완료! 출하 가능합니다.`);
        } else {
            const fcrSource = isAutoFcr ? `실측 기반 FCR(${currentFcr})` : `설정 FCR(${currentFcr})`;
            setPredictionText(`${fcrSource} 분석 결과, 일일 평균 ${individualGrowthG.toFixed(2)}g 성장 중입니다. 목표까지 ${calcDays.toLocaleString()}일 예상됩니다.`);
        }

    }, [stockingCount, targetWeight, feedAmount, avgWeight, prevWeight, manualFcr]);

    return {
        // State & Setters
        stockingCount, setStockingCount,
        targetWeight, setTargetWeight,
        manualFcr, setManualFcr,
        feedAmount, setFeedAmount,
        avgWeight, setAvgWeight,
        prevWeight, setPrevWeight,

        // Calculated Results
        showInsight,
        daysRemaining,
        growthRate,
        confidence,
        predictionText,
        calculatedFcr,
    };
};
