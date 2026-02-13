/**
 * 사료 시험성적서 AI OCR 분석 서비스
 * 
 * 기능:
 * 1. 바코드 스캔으로 사료 정보 조회 (KoreanFeed 데이터베이스 연동)
 * 2. 시험성적서 사진 → AI OCR → 영양소 자동 추출
 * 3. 영양소 데이터 DB 저장
 */

const db = require('../database/connection');
const fetch = require('node-fetch');
const FormData = require('form-data');
const fs = require('fs');

// ============================================
// OpenAI Vision API 설정
// ============================================

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// ============================================
// 바코드 스캔 처리
// ============================================

/**
 * 바코드로 사료 정보 조회
 * 1. 로컬 DB에서 먼저 검색
 * 2. 없으면 외부 API 또는 수동 입력 안내
 */
async function lookupFeedByBarcode(barcode) {
    // 로컬 DB 검색
    const result = await db.query(`
        SELECT fp.*, faa.*
        FROM feed_products fp
        LEFT JOIN feed_amino_acids faa ON faa.feed_id = fp.id
        WHERE fp.barcode = $1
    `, [barcode]);

    if (result.rows.length > 0) {
        return {
            found: true,
            source: 'local_db',
            data: formatFeedData(result.rows[0])
        };
    }

    // 외부 API 검색 시도 (한국사료협회 등)
    // TODO: 실제 API 연동 시 구현

    return {
        found: false,
        barcode: barcode,
        message: '등록되지 않은 사료입니다. 시험성적서 사진을 업로드하거나 수동 입력해주세요.'
    };
}

// ============================================
// AI OCR 시험성적서 분석
// ============================================

/**
 * 사료 시험성적서 이미지 분석
 * OpenAI GPT-4 Vision API 사용
 */
async function analyzeFeedCertificate(imagePath) {
    if (!OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY가 설정되지 않았습니다.');
    }

    // 이미지를 base64로 변환
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = imagePath.endsWith('.png') ? 'image/png' : 'image/jpeg';

    const prompt = `이 사료 시험성적서 이미지를 분석하여 다음 정보를 JSON 형식으로 추출해주세요.
반드시 아래 형식을 정확히 따라주세요:

{
    "product_info": {
        "brand": "제조사명",
        "product_name": "제품명",
        "lot_number": "LOT 번호 (있는 경우)"
    },
    "proximate_analysis": {
        "protein_percent": 조단백질 함량 (숫자만),
        "fat_percent": 조지방 함량 (숫자만),
        "fiber_percent": 조섬유 함량 (숫자만),
        "ash_percent": 조회분 함량 (숫자만),
        "moisture_percent": 수분 함량 (숫자만)
    },
    "amino_acids": {
        "arginine": 아르기닌 (% of protein, 숫자만),
        "histidine": 히스티딘 (% of protein, 숫자만),
        "isoleucine": 이소류신 (% of protein, 숫자만),
        "leucine": 류신 (% of protein, 숫자만),
        "lysine": 리신 (% of protein, 숫자만),
        "methionine": 메티오닌 (% of protein, 숫자만),
        "phenylalanine": 페닐알라닌 (% of protein, 숫자만),
        "threonine": 트레오닌 (% of protein, 숫자만),
        "tryptophan": 트립토판 (% of protein, 숫자만),
        "valine": 발린 (% of protein, 숫자만)
    },
    "vitamins": {
        "vitamin_a_iu": 비타민A (IU/kg, 숫자만),
        "vitamin_c_mg": 비타민C (mg/kg, 숫자만),
        "vitamin_d_iu": 비타민D (IU/kg, 숫자만),
        "vitamin_e_mg": 비타민E (mg/kg, 숫자만)
    },
    "minerals": {
        "calcium_percent": 칼슘 (%, 숫자만),
        "phosphorus_percent": 인 (%, 숫자만),
        "selenium_mg": 셀레늄 (mg/kg, 숫자만),
        "zinc_mg": 아연 (mg/kg, 숫자만)
    },
    "confidence": 분석 신뢰도 (0.0 ~ 1.0)
}

이미지에 해당 정보가 없는 경우 null을 입력하세요.
JSON만 출력하고 다른 설명은 하지 마세요.`;

    try {
        const response = await fetch(OPENAI_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'text', text: prompt },
                            {
                                type: 'image_url',
                                image_url: {
                                    url: `data:${mimeType};base64,${base64Image}`,
                                    detail: 'high'
                                }
                            }
                        ]
                    }
                ],
                max_tokens: 2000,
                temperature: 0.1  // 정확한 추출을 위해 낮은 온도
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(`OpenAI API 오류: ${error.error?.message || response.statusText}`);
        }

        const data = await response.json();
        const content = data.choices[0].message.content;

        // JSON 파싱
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('AI 응답에서 JSON을 찾을 수 없습니다.');
        }

        const parsedData = JSON.parse(jsonMatch[0]);

        return {
            success: true,
            data: parsedData,
            raw_response: content
        };

    } catch (error) {
        console.error('시험성적서 분석 오류:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * 분석 결과를 DB에 저장
 */
async function saveFeedFromAnalysis(analysisResult, barcode = null) {
    const { product_info, proximate_analysis, amino_acids, vitamins, minerals } = analysisResult;

    return await db.transaction(async (client) => {
        // 1. feed_products 저장
        const feedResult = await client.query(`
            INSERT INTO feed_products (
                brand, product_name, barcode,
                protein_percent, fat_percent, fiber_percent, ash_percent
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
        `, [
            product_info.brand,
            product_info.product_name,
            barcode,
            proximate_analysis?.protein_percent,
            proximate_analysis?.fat_percent,
            proximate_analysis?.fiber_percent,
            proximate_analysis?.ash_percent
        ]);

        const feedId = feedResult.rows[0].id;

        // 2. feed_amino_acids 저장
        await client.query(`
            INSERT INTO feed_amino_acids (
                feed_id,
                arginine, histidine, isoleucine, leucine, lysine,
                methionine, phenylalanine, threonine, tryptophan, valine,
                vitamin_a_iu, vitamin_c_mg, vitamin_d_iu, vitamin_e_mg,
                calcium_percent, phosphorus_percent, selenium_mg, zinc_mg
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        `, [
            feedId,
            amino_acids?.arginine, amino_acids?.histidine, amino_acids?.isoleucine,
            amino_acids?.leucine, amino_acids?.lysine, amino_acids?.methionine,
            amino_acids?.phenylalanine, amino_acids?.threonine, amino_acids?.tryptophan,
            amino_acids?.valine,
            vitamins?.vitamin_a_iu, vitamins?.vitamin_c_mg, vitamins?.vitamin_d_iu, vitamins?.vitamin_e_mg,
            minerals?.calcium_percent, minerals?.phosphorus_percent, minerals?.selenium_mg, minerals?.zinc_mg
        ]);

        return {
            feedId: feedId,
            productName: product_info.product_name,
            brand: product_info.brand
        };
    });
}

// ============================================
// 영양소 결핍 분석
// ============================================

/**
 * 사료의 영양소 결핍 여부 분석
 * 미꾸리 필수 아미노산 요구량 기준
 */
function analyzeNutrientDeficiency(aminoAcids) {
    // 미꾸리(Misgurnus) 필수 아미노산 요구량 (% of protein)
    const requirements = {
        tryptophan: { required: 0.30, name: '트립토판', disease: '척추만곡증' },
        lysine: { required: 5.00, name: '리신', disease: '검은꼬리' },
        histidine: { required: 1.50, name: '히스티딘', disease: '백내장' },
        methionine: { required: 2.50, name: '메티오닌', disease: '백내장' },
        arginine: { required: 4.00, name: '아르기닌', disease: '면역 저하' },
        threonine: { required: 2.80, name: '트레오닌', disease: '성장 저하' },
        isoleucine: { required: 2.50, name: '이소류신', disease: '성장 저하' },
        leucine: { required: 3.50, name: '류신', disease: '성장 저하' },
        valine: { required: 2.80, name: '발린', disease: '성장 저하' },
        phenylalanine: { required: 3.20, name: '페닐알라닌', disease: '성장 저하' }
    };

    const deficiencies = [];
    const warnings = [];

    for (const [key, req] of Object.entries(requirements)) {
        const value = aminoAcids[key];

        if (value === null || value === undefined) {
            warnings.push({
                nutrient: req.name,
                status: 'NO_DATA',
                message: `${req.name} 데이터 없음 - 확인 필요`
            });
            continue;
        }

        const ratio = value / req.required;

        if (ratio < 0.8) {
            deficiencies.push({
                nutrient: req.name,
                current: value,
                required: req.required,
                ratio: ratio,
                severity: ratio < 0.5 ? 'SEVERE' : 'MODERATE',
                potentialDisease: req.disease,
                recommendation: `${req.name} 강화 사료 또는 보충제 권장`
            });
        } else if (ratio < 1.0) {
            warnings.push({
                nutrient: req.name,
                current: value,
                required: req.required,
                ratio: ratio,
                status: 'MARGINAL'
            });
        }
    }

    return {
        overallStatus: deficiencies.length > 0 ? 'DEFICIENT' :
            warnings.length > 0 ? 'MARGINAL' : 'ADEQUATE',
        deficiencies: deficiencies,
        warnings: warnings,
        diseaseRisks: deficiencies.map(d => d.potentialDisease).filter((v, i, a) => a.indexOf(v) === i)
    };
}

// ============================================
// 유틸리티
// ============================================

function formatFeedData(row) {
    return {
        id: row.id,
        brand: row.brand,
        productName: row.product_name,
        protein: row.protein_percent,
        fat: row.fat_percent,
        fiber: row.fiber_percent,
        ash: row.ash_percent,
        aminoAcids: {
            tryptophan: row.tryptophan,
            lysine: row.lysine,
            histidine: row.histidine,
            methionine: row.methionine,
            arginine: row.arginine,
            threonine: row.threonine,
            isoleucine: row.isoleucine,
            leucine: row.leucine,
            valine: row.valine,
            phenylalanine: row.phenylalanine
        }
    };
}

module.exports = {
    lookupFeedByBarcode,
    analyzeFeedCertificate,
    saveFeedFromAnalysis,
    analyzeNutrientDeficiency
};
