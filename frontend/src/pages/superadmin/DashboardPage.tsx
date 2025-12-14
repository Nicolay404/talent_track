import React from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';

const DashboardPage: React.FC = () => {
  return (
    <DashboardShell>
      <div className="glass-card p-6">
        <h2 className="mb-2 text-lg font-semibold">Resumen general</h2>
        <p className="text-sm text-slate-300">
          Aquí irán KPIs de empresas, usuarios, asistencia y desempeño para el rol SuperAdmin.
        </p>
      </div>
    </DashboardShell>
  );
};

export default DashboardPage;
