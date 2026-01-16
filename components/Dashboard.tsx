import React from 'react';
import { TankData } from '../types';
import { MOCK_TANKS } from '../constants';

interface DashboardProps {
  onTankSelect: (id: string) => void;
  triggerEmergency: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onTankSelect, triggerEmergency }) => {
  return (
    <div className="flex flex-col gap-5 pb-24">
      {/* Header Profile Section */}
      <div className="p-5 flex items-center gap-4">
        <div 
          className="relative h-16 w-16 rounded-full border-2 border-accent shadow-[0_0_15px_rgba(0,251,188,0.3)] bg-cover bg-center"
          style={{ backgroundImage: 'url("https://picsum.photos/id/64/200/200")' }}
        >
          <div className="absolute bottom-0 right-0 h-4 w-4 bg-accent rounded-full border-2 border-surface-dark"></div>
        </div>
        <div className="flex flex-col">
          <p className="text-white text-xl font-bold leading-tight font-body">안녕하세요, 김양식님</p>
          <div className="flex items-center gap-1.5 mt-1 text-text-muted">
            <span className="material-symbols-outlined text-sm">location_on</span>
            <span className="text-sm font-medium">제1양식장 - A구역</span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 text-text-muted">
            <span className="material-symbols-outlined text-sm">cloud</span>
            <span className="text-sm font-medium">26°C 약간 흐림</span>
          </div>
        </div>
      </div>

      {/* System Status Banner */}
      <div className="px-4">
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary/90 to-primary/60 p-4 shadow-lg border border-primary/40">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-accent/20 rounded-full blur-2xl"></div>
          <div className="flex items-center gap-4 relative z-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/20 text-accent shadow-[0_0_10px_rgba(0,251,188,0.4)]">
              <span className="material-symbols-outlined text-3xl">check_circle</span>
            </div>
            <div className="flex flex-col">
              <p className="text-white text-lg font-bold leading-tight font-body">모든 시스템 정상</p>
              <p className="text-blue-100 text-sm">현재 모든 수조의 수질이 최적입니다.</p>
            </div>
            <button onClick={triggerEmergency} className="ml-auto bg-white/10 hover:bg-white/20 text-white rounded-lg p-2 transition-colors" title="Simulate Emergency">
               <span className="material-symbols-outlined">warning</span> 
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-4 w-full overflow-x-auto no-scrollbar">
        <div className="flex gap-3 min-w-max">
          {[
            { label: '전체 급이', icon: 'water_drop', color: 'text-accent' },
            { label: '에어레이터', icon: 'wind_power', color: 'text-blue-400' },
            { label: '조명 제어', icon: 'lightbulb', color: 'text-yellow-400' },
            { label: '비상 정지', icon: 'stop_circle', color: 'text-red-400' },
          ].map((action, idx) => (
            <button key={idx} className="flex items-center gap-2 px-4 py-2 bg-surface-card rounded-full border border-gray-700 shadow-sm active:scale-95 transition-transform">
              <span className={`material-symbols-outlined ${action.color} text-sm`}>{action.icon}</span>
              <span className="text-sm font-medium font-body text-gray-200">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tank Cards */}
      <div className="flex flex-col gap-4 px-4">
        {MOCK_TANKS.map((tank) => (
          <TankCard key={tank.id} tank={tank} onClick={() => onTankSelect(tank.id)} />
        ))}
      </div>
      
       {/* Recent Alerts (Bottom) */}
       <div className="px-4 mt-2">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white text-lg font-bold font-body">최근 알림</h3>
          <button className="text-primary text-sm font-medium hover:underline">모두 보기</button>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 p-3 bg-surface-card rounded-lg border-l-4 border-warning shadow-sm">
            <div className="p-2 rounded-full bg-warning/10 text-warning">
              <span className="material-symbols-outlined text-lg">thermostat</span>
            </div>
            <div className="flex-1">
              <p className="text-white text-sm font-semibold font-body">수온 경고</p>
              <p className="text-gray-400 text-xs font-body">수조 02가 목표 온도보다 2.4°C 낮습니다.</p>
            </div>
            <span className="text-gray-500 text-xs">10분 전</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const TankCard: React.FC<{ tank: TankData; onClick: () => void }> = ({ tank, onClick }) => {
  return (
    <div onClick={onClick} className="bg-surface-card rounded-xl overflow-hidden shadow-lg border border-gray-800 relative cursor-pointer active:scale-[0.99] transition-transform">
      {/* Tank Image Header */}
      <div className="relative h-32">
        <div 
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 hover:scale-105" 
          style={{ backgroundImage: `url("${tank.imageUrl}")` }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-t from-surface-card via-surface-card/60 to-transparent"></div>
        
        {/* Status Badge */}
        {tank.status === 'warning' && (
           <div className="absolute top-3 right-3">
             <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-warning opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-warning"></span>
            </span>
           </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex justify-between items-end">
          <div>
            <h2 className="text-white text-xl font-bold tracking-tight font-display">{tank.name} - {tank.type}</h2>
            <p className="text-gray-400 text-xs font-medium">최종 업데이트: {tank.lastUpdated}</p>
          </div>
          <div className="flex items-center gap-1 bg-accent/10 px-2 py-1 rounded-md border border-accent/20 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
            <span className="text-accent text-xs font-bold uppercase">실시간</span>
          </div>
        </div>
      </div>

      {/* Tank Metrics */}
      <div className="p-4 grid grid-cols-3 gap-3">
        <MetricBox label="수온" value={`${tank.temp}°C`} icon="thermometer" status={tank.status === 'warning' ? 'low' : 'normal'} />
        <MetricBox label="pH" value={tank.ph.toString()} icon="science" status="normal" />
        <MetricBox label="용존산소" value={tank.oxygen.toString()} icon="water" status={tank.oxygen < 4 ? 'critical' : 'normal'} />
      </div>

      {/* Quick Controls */}
      <div className="px-4 pb-4 pt-0 flex gap-3">
        <button className="flex-1 py-2.5 px-3 rounded-lg bg-primary/10 hover:bg-primary/20 text-blue-300 text-sm font-semibold flex items-center justify-center gap-2 transition-colors border border-primary/20">
          <span className="material-symbols-outlined text-lg">settings_input_component</span>
          설정 조정
        </button>
        <div className="h-auto w-[1px] bg-gray-700"></div>
        <div className="flex items-center gap-3 pl-2">
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" defaultChecked />
            <div className="w-9 h-5 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
            <span className="ml-2 text-xs font-medium text-gray-300">펌프</span>
          </label>
        </div>
      </div>
    </div>
  );
};

const MetricBox: React.FC<{ label: string; value: string; icon: string; status: 'normal' | 'low' | 'critical' }> = ({ label, value, icon, status }) => {
  let statusColor = "text-accent";
  let statusIcon = "trending_flat";
  let statusText = "안정";

  if (status === 'low') {
    statusColor = "text-warning";
    statusIcon = "arrow_drop_down";
    statusText = "낮음";
  } else if (status === 'critical') {
    statusColor = "text-red-500";
    statusIcon = "warning";
    statusText = "위험";
  }

  return (
    <div className={`flex flex-col gap-1 p-3 rounded-lg bg-surface-dark border ${status === 'critical' ? 'border-red-500/50' : 'border-gray-700/50'}`}>
      <div className="flex items-center gap-1">
        <span className="material-symbols-outlined text-gray-400 text-base">{icon}</span>
        <p className="text-gray-400 text-xs font-medium">{label}</p>
      </div>
      <p className="text-white text-lg font-bold font-display">{value}</p>
      <div className={`flex items-center gap-1 ${statusColor} text-xs`}>
        <span className="material-symbols-outlined text-[14px]">{statusIcon}</span>
        <span>{statusText}</span>
      </div>
    </div>
  );
};

export default Dashboard;