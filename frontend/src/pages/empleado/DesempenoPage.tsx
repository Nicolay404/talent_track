import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, Award, Calendar, CheckCircle, AlertCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';

const DesempenoPage: React.FC = () => {
  const { usuario } = useAuth();
  
  // Datos simulados de evaluación personal
  const miDesempeno = {
    puntajeGeneral: 88,
    productividad: 92,
    calidad: 85,
    puntualidad: 90,
    colaboracion: 86,
  };

  const objetivos = [
    { id: 1, titulo: 'Completar capacitación en React', progreso: 80, fecha_limite: '2025-01-31', estado: 'en_progreso' },
    { id: 2, titulo: 'Mejorar tiempo de respuesta', progreso: 100, fecha_limite: '2025-01-15', estado: 'completado' },
    { id: 3, titulo: 'Participar en 3 proyectos colaborativos', progreso: 67, fecha_limite: '2025-02-28', estado: 'en_progreso' },
    { id: 4, titulo: 'Reducir errores en 20%', progreso: 45, fecha_limite: '2025-02-15', estado: 'en_progreso' },
  ];

  const evaluaciones = [
    { periodo: '2024-Q4', puntaje: 85, fecha: '2024-12-20', comentario: 'Buen desempeño general' },
    { periodo: '2024-Q3', puntaje: 82, fecha: '2024-09-25', comentario: 'Mejora continua observada' },
    { periodo: '2024-Q2', puntaje: 88, fecha: '2024-06-28', comentario: 'Excelente trabajo en equipo' },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mi Desempeño</h2>
        <p className="text-slate-500 dark:text-slate-400">Visualiza tu progreso y objetivos personales</p>
      </div>

      {/* Puntaje General */}
      <Card>
        <div className="text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Puntaje General</p>
          <div className="relative inline-flex items-center justify-center w-32 h-32">
            <svg className="transform -rotate-90 w-32 h-32">
              <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-200 dark:text-slate-700" />
              <circle 
                cx="64" cy="64" r="56" 
                stroke="currentColor" 
                strokeWidth="8" 
                fill="transparent" 
                strokeDasharray={`${miDesempeno.puntajeGeneral * 3.51} 351.86`}
                className="text-brand-600" 
              />
            </svg>
            <span className="absolute text-3xl font-bold text-slate-900 dark:text-white">{miDesempeno.puntajeGeneral}%</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-4">Periodo actual: Enero 2025</p>
        </div>
      </Card>

      {/* Métricas detalladas */}
      <Card title="Métricas de Desempeño">
        <div className="space-y-4">
          {[
            { label: 'Productividad', valor: miDesempeno.productividad, color: 'from-green-500 to-green-600' },
            { label: 'Calidad del Trabajo', valor: miDesempeno.calidad, color: 'from-blue-500 to-blue-600' },
            { label: 'Puntualidad', valor: miDesempeno.puntualidad, color: 'from-purple-500 to-purple-600' },
            { label: 'Colaboración', valor: miDesempeno.colaboracion, color: 'from-orange-500 to-orange-600' },
          ].map((metrica) => (
            <div key={metrica.label}>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">{metrica.label}</span>
                <span className="font-semibold text-slate-900 dark:text-white">{metrica.valor}%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                <div 
                  className={`bg-gradient-to-r ${metrica.color} h-2.5 rounded-full transition-all duration-300`}
                  style={{ width: `${metrica.valor}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Mis objetivos */}
      <Card title="Mis Objetivos">
        <div className="space-y-3">
          {objetivos.map((objetivo) => (
            <div key={objetivo.id} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border-l-4 border-brand-500">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-slate-900 dark:text-white">{objetivo.titulo}</h4>
                    {objetivo.estado === 'completado' ? (
                      <CheckCircle size={16} className="text-green-500" />
                    ) : (
                      <AlertCircle size={16} className="text-orange-500" />
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      Vence: {new Date(objetivo.fecha_limite).toLocaleDateString()}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full ${
                      objetivo.estado === 'completado' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                    }`}>
                      {objetivo.estado === 'completado' ? 'Completado' : 'En progreso'}
                    </span>
                  </div>
                </div>
                <span className="text-lg font-bold text-brand-600 ml-4">{objetivo.progreso}%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    objetivo.progreso === 100 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                    'bg-gradient-to-r from-brand-500 to-brand-600'
                  }`}
                  style={{ width: `${objetivo.progreso}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Historial de evaluaciones */}
      <Card title="Historial de Evaluaciones">
        <div className="space-y-3">
          {evaluaciones.map((evaluacion, index) => (
            <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white ${
                  evaluacion.puntaje >= 85 ? 'bg-gradient-to-br from-green-500 to-green-600' :
                  evaluacion.puntaje >= 70 ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                  'bg-gradient-to-br from-orange-500 to-orange-600'
                }`}>
                  {evaluacion.puntaje}
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{evaluacion.periodo}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{evaluacion.comentario}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    Fecha: {new Date(evaluacion.fecha).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <Award className="text-slate-300 dark:text-slate-700" size={24} />
            </div>
          ))}
        </div>
      </Card>

      {/* Reconocimientos */}
      <Card title="Reconocimientos Recientes">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { titulo: 'Empleado del Mes', fecha: 'Diciembre 2024', icono: Award, color: 'from-yellow-500 to-yellow-600' },
            { titulo: 'Puntualidad Perfecta', fecha: 'Noviembre 2024', icono: Target, color: 'from-green-500 to-green-600' },
            { titulo: 'Trabajo en Equipo', fecha: 'Octubre 2024', icono: TrendingUp, color: 'from-blue-500 to-blue-600' },
          ].map((reconocimiento, index) => {
            const Icono = reconocimiento.icono;
            return (
              <div key={index} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 text-center">
                <div className={`w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br ${reconocimiento.color} flex items-center justify-center`}>
                  <Icono size={32} className="text-white" />
                </div>
                <h4 className="font-semibold text-slate-900 dark:text-white mb-1">{reconocimiento.titulo}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{reconocimiento.fecha}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default DesempenoPage;
