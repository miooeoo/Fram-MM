import React, { createContext, useContext, useState, ReactNode } from 'react';

// 경영 데이터 타입 정의
export interface BusinessData {
    netProfit: number;      // 예상 순수익 (원)
    targetFcr: number;      // 목표 FCR
    currentFcr: number;     // 현재 FCR
    bepDate: string;        // 손익분기점 도달 예정일 (YYYY-MM-DD)
    costSaved: number;      // 비용 절감액 (원)
    insightMessage: string; // 인사이트 메시지 (한줄 평)
}

// 초기 기본값 (데모용)
const DEFAULT_DATA: BusinessData = {
    netProfit: 53790000,
    targetFcr: 1.1,
    currentFcr: 1.25,
    bepDate: '2026-03-15',
    costSaved: 12500000,
    insightMessage: '사료 효율 개선으로 순수익 12% 증가 예상'
};

interface BusinessContextType {
    businessData: BusinessData;
    updateBusinessData: (data: Partial<BusinessData>) => void;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

export const BusinessProvider = ({ children }: { children: ReactNode }) => {
    const [businessData, setBusinessData] = useState<BusinessData>(DEFAULT_DATA);

    const updateBusinessData = (data: Partial<BusinessData>) => {
        setBusinessData(prev => ({ ...prev, ...data }));
    };

    return (
        <BusinessContext.Provider value={{ businessData, updateBusinessData }}>
            {children}
        </BusinessContext.Provider>
    );
};

export const useBusiness = () => {
    const context = useContext(BusinessContext);
    if (!context) {
        throw new Error('useBusiness must be used within a BusinessProvider');
    }
    return context;
};
