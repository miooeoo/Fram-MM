import React, { useState, useEffect } from 'react';
import { MOCK_CCTVS } from '../constants';
import { CCTVData } from '../types';

const CCTVMonitor: React.FC = () => {
  const [selectedCam, setSelectedCam] = useState<CCTVData>(MOCK_CCTVS[0]);
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleString('ko-KR', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-surface-dark pb-24">
      {/* Header */}
      <header className="flex items-center bg-surface-dark p-4 sticky top-0 z-50 border-b border-gray-800">
        <h2 className="text-white text-lg font-bold leading-tight flex-1 font-display">CCTV 관제</h2>
        <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-red-500/10 border border-red-500/20">
          <div className="size-2 rounded-full bg-red-500 animate-pulse"></div>
          <p className="text-red-400 text-xs font-bold uppercase tracking-wider">LIVE REC</p>
        </div>
      </header>

      <main className="flex-1 flex flex-col p-4 gap-4">
        {/* Main Viewer */}
        <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-gray-700 group">
            {/* Screen Content */}
            {selectedCam.status === 'online' ? (
                <>
                <img 
                    src={selectedCam.imageUrl} 
                    alt="CCTV Feed" 
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                />
                {/* Overlay UI */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none"></div>
                
                {/* Scanlines Effect */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_4px,3px_100%] pointer-events-none"></div>

                {/* Top Info */}
                <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-20">
                    <div className="flex flex-col">
                        <span className="text-white/90 font-mono text-lg font-bold drop-shadow-md">{selectedCam.name}</span>
                        <span className="text-accent/80 font-mono text-xs drop-shadow-md">{selectedCam.location}</span>
                    </div>
                    <div className="text-white/90 font-mono text-sm font-bold drop-shadow-md tracking-wider">
                        {currentTime}
                    </div>
                </div>

                {/* Center Target (Decorative) */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 border border-white/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-50 transition-opacity z-20">
                    <div className="w-1 h-1 bg-white/50 rounded-full"></div>
                </div>
                </>
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-gray-500 z-20">
                    <span className="material-symbols-outlined text-4xl mb-2 opacity-50">videocam_off</span>
                    <span className="font-mono text-sm">SIGNAL LOST</span>
                </div>
            )}
            
            {/* Controls Overlay */}
            <div className="absolute bottom-4 right-4 z-30 flex gap-2">
                 <button className="p-2 bg-black/50 hover:bg-accent/80 hover:text-black text-white rounded-lg backdrop-blur-sm border border-white/10 transition-colors active:scale-95">
                    <span className="material-symbols-outlined text-xl">fullscreen</span>
                 </button>
                 <button className="p-2 bg-black/50 hover:bg-white/90 hover:text-black text-white rounded-lg backdrop-blur-sm border border-white/10 transition-colors active:scale-95">
                    <span className="material-symbols-outlined text-xl">camera_alt</span>
                 </button>
            </div>
        </div>

        {/* PTZ Controls (Mock) */}
        <div className="grid grid-cols-2 gap-4">
             <div className="bg-surface-card p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center gap-2 shadow-md">
                 <p className="text-xs text-gray-400 font-bold mb-1">PTZ 컨트롤</p>
                 <div className="grid grid-cols-3 gap-1">
                     <div className="w-10 h-10"></div>
                     <button className="w-10 h-10 bg-surface-lighter hover:bg-primary hover:text-white rounded flex items-center justify-center text-gray-400 transition-colors active:bg-primary/80"><span className="material-symbols-outlined">keyboard_arrow_up</span></button>
                     <div className="w-10 h-10"></div>
                     
                     <button className="w-10 h-10 bg-surface-lighter hover:bg-primary hover:text-white rounded flex items-center justify-center text-gray-400 transition-colors active:bg-primary/80"><span className="material-symbols-outlined">keyboard_arrow_left</span></button>
                     <div className="w-10 h-10 bg-surface-dark rounded-full flex items-center justify-center border border-gray-700"><span className="w-2 h-2 bg-gray-500 rounded-full"></span></div>
                     <button className="w-10 h-10 bg-surface-lighter hover:bg-primary hover:text-white rounded flex items-center justify-center text-gray-400 transition-colors active:bg-primary/80"><span className="material-symbols-outlined">keyboard_arrow_right</span></button>

                     <div className="w-10 h-10"></div>
                     <button className="w-10 h-10 bg-surface-lighter hover:bg-primary hover:text-white rounded flex items-center justify-center text-gray-400 transition-colors active:bg-primary/80"><span className="material-symbols-outlined">keyboard_arrow_down</span></button>
                     <div className="w-10 h-10"></div>
                 </div>
             </div>

             <div className="bg-surface-card p-4 rounded-xl border border-gray-700 flex flex-col justify-between shadow-md">
                 <div>
                    <p className="text-xs text-gray-400 font-bold mb-2">상태 정보</p>
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">연결 상태</span>
                            <span className={`font-mono font-bold ${selectedCam.status === 'online' ? 'text-accent' : 'text-red-500'}`}>
                                {selectedCam.status === 'online' ? '정상' : '연결 끊김'}
                            </span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">해상도</span>
                            <span className="text-white font-mono">1080p</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">FPS</span>
                            <span className="text-white font-mono">30</span>
                        </div>
                    </div>
                 </div>
                 <button className="w-full mt-2 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold rounded border border-red-500/20 transition-colors">
                     긴급 녹화 저장
                 </button>
             </div>
        </div>

        {/* Camera List Grid */}
        <div>
            <h3 className="text-white text-md font-bold mb-3 font-display">카메라 목록</h3>
            <div className="grid grid-cols-2 gap-3">
                {MOCK_CCTVS.map(cam => (
                    <button 
                        key={cam.id}
                        onClick={() => setSelectedCam(cam)}
                        className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all group ${
                            selectedCam.id === cam.id 
                            ? 'border-accent shadow-[0_0_15px_rgba(0,251,188,0.3)]' 
                            : 'border-transparent hover:border-gray-600'
                        }`}
                    >
                        <img src={cam.imageUrl} className={`w-full h-full object-cover ${cam.status === 'offline' ? 'grayscale opacity-30' : ''}`} alt={cam.name} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                        <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center">
                            <span className="text-xs text-white font-bold truncate">{cam.name}</span>
                            {cam.status === 'offline' && <span className="text-[10px] bg-red-500 text-white px-1 rounded">OFF</span>}
                        </div>
                        {selectedCam.id === cam.id && (
                             <div className="absolute inset-0 bg-accent/10 flex items-center justify-center">
                                 <span className="material-symbols-outlined text-accent drop-shadow-md">play_circle</span>
                             </div>
                        )}
                    </button>
                ))}
            </div>
        </div>

      </main>
    </div>
  );
};

export default CCTVMonitor;