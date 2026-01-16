import React from 'react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResolve: () => void;
}

const EmergencyModal: React.FC<EmergencyModalProps> = ({ isOpen, onClose, onResolve }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity" onClick={onClose}></div>
      
      <div className="relative w-full max-w-sm bg-surface-dark border border-warning rounded-2xl shadow-[0_0_50px_rgba(255,140,0,0.3)] overflow-hidden flex flex-col animate-bounce-slight">
        {/* Top Warning Bar */}
        <div className="h-2 w-full bg-warning animate-pulse"></div>
        
        <div className="p-6 flex flex-col items-center text-center">
          {/* Pulsing Icon */}
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-warning/20 rounded-full animate-ping"></div>
            <div className="relative bg-warning/10 p-4 rounded-full border-2 border-warning text-warning">
              <span className="material-symbols-outlined text-5xl font-bold fill">warning</span>
            </div>
          </div>

          <h2 className="text-white text-2xl font-bold uppercase tracking-wider mb-2 font-display">경보</h2>
          <p className="text-gray-300 text-lg leading-snug mb-6 break-keep font-body">
            3번 수조 용존산소량 급락!
          </p>

          {/* Critical Data Card */}
          <div className="w-full bg-black/40 rounded-lg border border-gray-700 p-4 mb-6 flex items-center justify-between">
            <div className="text-left">
              <p className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-1">현재 수치</p>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold text-white tabular-nums tracking-tighter font-display">3.2</span>
                <span className="text-sm text-gray-400 font-medium">mg/L</span>
              </div>
            </div>
            <div className="h-12 w-px bg-gray-700 mx-2"></div>
            <div className="text-right flex flex-col items-end">
              <div className="flex items-center text-red-500 mb-1">
                <span className="material-symbols-outlined text-xl">arrow_downward</span>
                <span className="font-bold text-sm font-display">-0.4</span>
              </div>
              <p className="text-xs text-gray-500 font-display">목표: &gt; 6.0</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="w-full flex flex-col gap-3">
            <button 
              onClick={onResolve}
              className="group relative w-full h-14 bg-accent hover:bg-emerald-400 active:scale-[0.98] transition-all rounded-xl flex items-center justify-center gap-3 overflow-hidden shadow-lg shadow-accent/20"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 rounded-xl"></div>
              <span className="material-symbols-outlined text-black font-semibold text-2xl z-10">toys_fan</span>
              <span className="text-black font-bold text-lg tracking-tight z-10 font-body">산소 공급기 가동</span>
            </button>
            
            <button className="w-full h-14 bg-transparent border-2 border-gray-700 hover:border-gray-500 hover:bg-white/5 active:scale-[0.98] transition-all rounded-xl flex items-center justify-center gap-3 text-white">
              <span className="material-symbols-outlined text-gray-300 text-2xl">call</span>
              <span className="font-bold text-lg tracking-tight font-body">담당자 호출</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-[#0f0f0f] p-3 flex justify-between items-center border-t border-gray-800">
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px] animate-spin">sync</span>
            실시간 데이터
          </span>
          <button className="text-xs font-medium text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-white/5 transition-colors">
            5분 후 알림
          </button>
        </div>

        {/* Close Button */}
        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>
    </div>
  );
};

export default EmergencyModal;