import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { MOCK_TANKS, OXYGEN_HISTORY } from '../constants';

interface TankDetailProps {
  tankId: string;
  onBack: () => void;
}

const TankDetail: React.FC<TankDetailProps> = ({ tankId, onBack }) => {
  const tank = MOCK_TANKS.find(t => t.id === tankId) || MOCK_TANKS[0];

  return (
    <div className="flex flex-col min-h-screen bg-surface-dark pb-10">
      {/* Header */}
      <header className="sticky top-0 z-50 flex items-center bg-surface-dark p-4 border-b border-gray-800/50 backdrop-blur-md bg-opacity-90">
        <button onClick={onBack} className="text-white flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 transition-colors">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="text-white text-lg font-bold leading-tight tracking-tight flex-1 text-center font-display">{tank.name}</h2>
        <div className="flex items-center justify-end gap-2 px-2 py-1 rounded-full bg-accent/10">
          <div className="size-2 rounded-full bg-accent animate-pulse"></div>
          <p className="text-accent text-xs font-bold leading-normal tracking-wide uppercase">실시간</p>
        </div>
      </header>

      {/* Status Alert */}
      <div className="px-4 py-3">
        <div className="flex items-center gap-3 rounded-lg bg-accent/10 border border-accent/20 p-3">
          <span className="material-symbols-outlined text-accent text-xl">check_circle</span>
          <p className="text-accent text-sm font-medium font-body">모든 수치가 최적 범위 내에 있습니다</p>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="px-4 py-2">
        <div className="flex flex-col gap-2 rounded-xl border border-gray-700 bg-surface-card p-5 shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-400 text-sm font-medium leading-normal mb-1">용존 산소량 (DO)</p>
              <div className="flex items-baseline gap-2">
                <p className="text-white tracking-tight text-[36px] font-bold leading-none font-display">{tank.oxygen}</p>
                <span className="text-gray-400 text-base font-medium">mg/L</span>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="inline-flex items-center gap-1 rounded bg-red-500/10 px-2 py-1 text-xs font-medium text-red-400">
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>trending_down</span>
                -0.2%
              </span>
              <p className="text-gray-500 text-xs font-normal mt-1">최근 3시간</p>
            </div>
          </div>

          <div className="relative mt-6 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={OXYGEN_HISTORY}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00FBBC" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00FBBC" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#172236', border: '1px solid #2e446b', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ display: 'none' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#00FBBC" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
                {/* Reference Line for Threshold - Visualized manually or via Recharts ReferenceLine */}
              </AreaChart>
            </ResponsiveContainer>
             {/* Threshold Line Visual */}
            <div className="absolute top-[70%] w-full border-t border-dashed border-red-500/30 flex items-center pointer-events-none">
              <span className="text-[10px] text-red-400/60 bg-surface-card px-1 absolute right-0 -top-2">임계 최소값</span>
            </div>
          </div>
          
          <div className="flex justify-between mt-0 px-2 text-gray-500 text-[10px] font-bold uppercase tracking-wider font-display">
            <span>12:00</span>
            <span>13:00</span>
            <span>14:00</span>
            <span>15:00</span>
          </div>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="flex gap-4 px-4 py-2">
        <MetricSmallCard 
          label="수온" 
          value={`${tank.temp}°C`} 
          icon="thermostat" 
          status="안정적" 
          trend="flat" 
          color="blue-400" 
        />
         <MetricSmallCard 
          label="pH 농도" 
          value={tank.ph.toString()} 
          icon="water_drop" 
          status="+0.5%" 
          trend="up" 
          color="accent" 
        />
      </div>

      {/* Controls */}
      <div className="px-4 pt-6 pb-2">
        <h3 className="text-white text-lg font-bold leading-tight tracking-[-0.015em] mb-4 font-display">장비 제어</h3>
        <div className="flex flex-col gap-3">
          <ControlRow label="에어레이터 펌프" subLabel="상태: 가동 중 (자동)" icon="wind_power" active={true} color="blue" />
          <ControlRow label="수조 히터" subLabel="상태: 꺼짐" icon="mode_heat" active={false} color="orange" />
          <ControlRow label="자동 급이기" subLabel="다음: 18:00" icon="set_meal" active={true} color="purple" />
        </div>
      </div>
    </div>
  );
};

const MetricSmallCard: React.FC<any> = ({ label, value, icon, status, trend, color }) => {
  const isAccent = color === 'accent';
  const textColor = isAccent ? 'text-accent' : `text-${color}`;
  const bgColor = isAccent ? 'bg-accent/10' : `bg-${color}/10`;
  const iconBg = isAccent ? 'bg-accent/20' : `bg-${color}/20`;
  const blurColor = isAccent ? 'bg-accent/10' : `bg-${color}/10`;

  return (
    <div className={`flex min-w-0 flex-1 flex-col justify-between gap-3 rounded-xl bg-surface-card p-5 border border-gray-700 shadow-md relative overflow-hidden group`}>
      <div className={`absolute -right-6 -top-6 w-20 h-20 ${blurColor} rounded-full blur-xl group-hover:bg-opacity-30 transition-all`}></div>
      <div className="flex justify-between items-start z-10">
        <div className={`rounded-lg ${iconBg} p-2 ${textColor}`}>
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        </div>
        <p className={`${textColor} text-sm font-medium flex items-center`}>
          <span className="material-symbols-outlined text-[16px] mr-0.5">{trend === 'up' ? 'trending_up' : 'trending_flat'}</span>
          {status}
        </p>
      </div>
      <div className="z-10">
        <p className="text-gray-400 text-sm font-medium mb-1">{label}</p>
        <p className="text-white tracking-tight text-2xl font-bold font-display">{value}</p>
      </div>
    </div>
  );
};

const ControlRow: React.FC<any> = ({ label, subLabel, icon, active, color }) => {
  const [isOn, setIsOn] = React.useState(active);

  const colors: Record<string, string> = {
    blue: 'text-blue-400 bg-blue-500/10',
    orange: 'text-orange-400 bg-orange-500/10',
    purple: 'text-purple-400 bg-purple-500/10'
  };

  return (
    <div className={`flex flex-1 flex-row items-center justify-between gap-4 rounded-xl border border-gray-700 bg-surface-card p-4 shadow-sm ${!isOn && 'opacity-75'}`}>
      <div className="flex items-center gap-4">
        <div className={`flex items-center justify-center size-12 rounded-full ${colors[color]}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="text-white text-base font-bold leading-tight font-display">{label}</p>
          <p className="text-gray-400 text-sm font-normal leading-normal">{subLabel}</p>
        </div>
      </div>
      
      <label className={`relative flex h-[30px] w-[50px] cursor-pointer items-center rounded-full border-none p-1 transition-colors duration-200 ${isOn ? 'bg-primary' : 'bg-gray-800'}`}>
        <div className={`h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-all duration-200 transform ${isOn ? 'translate-x-[20px]' : 'translate-x-0'}`}></div>
        <input 
          type="checkbox" 
          className="invisible absolute" 
          checked={isOn}
          onChange={() => setIsOn(!isOn)}
        />
      </label>
    </div>
  );
};

export default TankDetail;