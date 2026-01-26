import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AttendanceChartProps {
  data?: { day: string; presence: number }[];
}

const defaultData = [
  { day: 'Lun', presence: 85 },
  { day: 'Mar', presence: 88 },
  { day: 'Mie', presence: 92 },
  { day: 'Jue', presence: 89 },
  { day: 'Vie', presence: 95 },
  { day: 'Sab', presence: 40 },
  { day: 'Dom', presence: 20 },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/20 dark:border-slate-700/30 p-3 rounded-xl shadow-glass">
        <p className="text-sm font-bold text-slate-900 dark:text-white mb-1">{label}</p>
        <p className="text-sm font-medium text-brand-600 dark:text-brand-400">
          Asistencia: <span className="text-lg font-bold">{payload[0].value}%</span>
        </p>
      </div>
    );
  }
  return null;
};

const AttendanceChart: React.FC<AttendanceChartProps> = ({ data = defaultData }) => {
  return (
    <div className="w-full h-full min-h-[250px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorPresence" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#D51F36" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#D51F36" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
          <XAxis 
            dataKey="day" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#94A3B8', fontSize: 12 }}
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#94A3B8', fontSize: 12 }}
            domain={[0, 100]}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#D51F36', strokeWidth: 1, strokeDasharray: '4 4' }} />
          <Area
            type="monotone"
            dataKey="presence"
            stroke="#D51F36"
            strokeWidth={3}
            fillOpacity={1}
            fill="url(#colorPresence)"
            animationDuration={1500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AttendanceChart;
