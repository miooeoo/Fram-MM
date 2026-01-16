import React from 'react';
import { AppRoute } from '../types';

interface BottomNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentRoute, onNavigate }) => {
  const navItems = [
    { id: AppRoute.DASHBOARD, label: '대시보드', icon: 'dashboard' },
    { id: AppRoute.CCTV, label: 'CCTV', icon: 'videocam' },
    { id: AppRoute.GROWTH_LOG, label: '성장', icon: 'trending_up', isMain: true },
    { id: 'settings', label: '설정', icon: 'settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface-dark border-t border-gray-800 pb-safe pt-2 px-6 shadow-[0_-5px_15px_rgba(0,0,0,0.3)] z-40">
      <ul className="flex justify-between items-center pb-4">
        {navItems.map((item) => {
          const isActive = currentRoute === item.id;
          
          if (item.isMain) {
             return (
               <li key={item.id} className="relative -top-6">
                 <button 
                  onClick={() => onNavigate(item.id as AppRoute)}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/40 active:scale-95 transition-transform border-4 border-surface-dark"
                 >
                   <span className="material-symbols-outlined text-3xl">{item.icon}</span>
                 </button>
                 <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-bold mt-1 text-primary">
                   {item.label}
                 </span>
               </li>
             )
          }

          return (
            <li key={item.id}>
              <button 
                onClick={() => onNavigate(item.id as AppRoute)}
                className={`flex flex-col items-center justify-end gap-1 transition-colors ${isActive ? 'text-primary' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <div className="flex h-8 items-center justify-center">
                  <span className={`material-symbols-outlined text-[28px] ${isActive ? 'fill' : ''}`}>{item.icon}</span>
                </div>
                <p className="text-xs font-medium leading-normal tracking-[0.015em]">{item.label}</p>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default BottomNav;