import React from 'react';
import { Sidebar } from './Sidebar';

export const MissionLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#050508]">
      {/* Noise texture overlay */}
      <div 
        className="fixed inset-0 pointer-events-none opacity-[0.015] z-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />
      
      <Sidebar />
      
      <main className="md:pl-64 min-h-screen relative z-10">
        <div className="max-w-[1600px] mx-auto p-4 pt-16 md:p-6 md:pt-6">
          {children}
        </div>
      </main>
    </div>
  );
};

export default MissionLayout;
