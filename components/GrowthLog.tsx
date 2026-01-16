import React from 'react';

const GrowthLog: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-surface-dark pb-24">
      {/* Header */}
      <header className="flex items-center bg-surface-dark p-4 sticky top-0 z-50 border-b border-gray-800">
        <h2 className="text-white text-lg font-bold leading-tight flex-1 text-center font-display">성장 일지</h2>
      </header>

      <main className="flex-1 flex flex-col p-4 gap-6">
        {/* Daily Input Section */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-white text-lg font-bold leading-tight font-body">일일 기록</h3>
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">오늘, 10월 24일</span>
          </div>
          <div className="bg-surface-card p-4 rounded-lg shadow-sm border border-gray-700">
            <div className="flex flex-col gap-4">
              <div className="flex gap-4">
                <label className="flex flex-col flex-1 gap-2">
                  <span className="text-gray-400 text-sm font-medium">사료 투입량 (kg)</span>
                  <div className="relative">
                    <input className="w-full bg-surface-dark border border-gray-600 rounded-lg p-3 text-base text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-600" placeholder="120" type="number"/>
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">kg</span>
                  </div>
                </label>
                <label className="flex flex-col flex-1 gap-2">
                  <span className="text-gray-400 text-sm font-medium">개체 중량 (g)</span>
                  <div className="relative">
                    <input className="w-full bg-surface-dark border border-gray-600 rounded-lg p-3 text-base text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-600" placeholder="450" type="number"/>
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">g</span>
                  </div>
                </label>
              </div>
              <button className="w-full flex items-center justify-center bg-surface-lighter hover:bg-gray-600 text-white text-sm font-bold h-10 rounded-lg transition-colors">
                 기록 저장
              </button>
            </div>
          </div>
        </section>

        {/* AI Insight Card */}
        <section className="flex flex-col gap-3">
          <h3 className="text-white text-lg font-bold leading-tight font-body">AI 인사이트</h3>
          <div className="bg-gradient-to-br from-surface-card to-surface-dark rounded-xl shadow-lg border border-gray-700 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
            
            <div className="p-5 flex flex-col gap-6 relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-white text-xl font-bold tracking-tight font-display">AI 출하 예측</h4>
                  <p className="text-gray-400 text-sm mt-1">수온 및 급이율 기반</p>
                </div>
                <span className="material-symbols-outlined text-primary text-3xl">psychology</span>
              </div>

              <div className="flex items-center gap-6">
                <div className="relative size-24 shrink-0">
                  <svg className="size-full -rotate-90" viewBox="0 0 36 36">
                    <path className="text-gray-700" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="100, 100" strokeWidth="3"></path>
                    <path className="text-primary drop-shadow-[0_0_10px_rgba(0,71,171,0.5)]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="85, 100" strokeWidth="3"></path>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-2xl font-bold text-white font-display">85%</span>
                  </div>
                </div>
                
                <div className="flex flex-col">
                  <p className="text-3xl font-bold text-white tracking-tighter font-display">15일</p>
                  <p className="text-blue-300 font-medium text-sm">뒤 출하 적기</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="flex size-2 bg-green-500 rounded-full animate-pulse"></span>
                    <span className="text-xs text-gray-400 font-mono">신뢰도: 98%</span>
                  </div>
                </div>
              </div>

              {/* Mini Bar Chart Visualization */}
              <div className="mt-2 pt-4 border-t border-gray-700/50">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-xs font-medium text-gray-400">성장 추이 (30일)</span>
                  <span className="text-xs font-bold text-primary">목표 대비 +12%</span>
                </div>
                <div className="h-16 w-full flex items-end gap-1">
                  {[30, 45, 40, 55, 60, 50, 75, 80, 70, 85, 90, 100].map((h, i) => (
                    <div 
                      key={i} 
                      style={{ height: `${h}%` }}
                      className={`w-1/12 rounded-t-sm ${i === 11 ? 'bg-primary shadow-[0_0_8px_rgba(0,71,171,0.6)]' : 'bg-primary/30'}`}
                    ></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Share Button */}
        <section className="mt-auto">
          <button className="w-full group relative flex items-center justify-center gap-3 overflow-hidden rounded-xl bg-primary px-6 py-4 text-white shadow-lg shadow-primary/25 transition-all hover:bg-blue-700 hover:shadow-primary/40 active:scale-[0.98]">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
            <span className="material-symbols-outlined">verified_user</span>
            <span className="font-bold tracking-wide">수질 인증샷 생성</span>
          </button>
          <p className="text-center text-xs text-gray-500 mt-3 px-8 leading-relaxed">
             블록체인으로 검증됨. 이 인증서를 공유하면 시장 가치가 최대 15% 상승합니다.
          </p>
        </section>
      </main>
    </div>
  );
};

export default GrowthLog;