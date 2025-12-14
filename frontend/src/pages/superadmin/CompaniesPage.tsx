import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import apiClient from '../../services/apiClient';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export type Empresa = {
  id: string;
  razon_social: string;
  nombre_comercial?: string | null;
  ruc?: string | null;
  pais: string;
  moneda: string;
  logo_url?: string | null;
  estado: string;
  creada_el: string;
};

interface EmpresaFormValues {
  razon_social: string;
  nombre_comercial?: string;
  ruc?: string;
  pais?: string;
  moneda?: string;
}

const CompaniesPage: React.FC = () => {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset } = useForm<EmpresaFormValues>();

  const loadEmpresas = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<Empresa[]>('/api/companies/empresas/');
      setEmpresas(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEmpresas();
  }, []);

  const onSubmit = async (values: EmpresaFormValues) => {
    await apiClient.post('/api/companies/empresas/', {
      ...values,
      pais: values.pais || 'Ecuador',
      moneda: values.moneda || 'USD',
    });
    reset();
    void loadEmpresas();
  };

  const toggleEstado = async (empresa: Empresa) => {
    const action = empresa.estado === 'activo' ? 'desactivar' : 'activar';
    await apiClient.post(`/api/companies/empresas/${empresa.id}/${action}/`);
    void loadEmpresas();
  };

  return (
    <DashboardShell>
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr),minmax(0,1.4fr)]">
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Empresas</h2>
            {loading && <span className="text-xs text-slate-400">Cargando…</span>}
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-800/80">
            <table className="min-w-full divide-y divide-slate-800/80 text-sm">
              <thead className="bg-slate-900/80">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-slate-300">Razón social</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-300">RUC</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-300">Estado</th>
                  <th className="px-4 py-2 text-right font-medium text-slate-300">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/40">
                {empresas.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2 text-sm text-slate-100">{e.razon_social}</td>
                    <td className="px-4 py-2 text-xs text-slate-400">{e.ruc || '—'}</td>
                    <td className="px-4 py-2 text-xs">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          e.estado === 'activo'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-600/30 text-slate-300'
                        }`}
                      >
                        {e.estado}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <Button
                        variant="ghost"
                        className="text-xs"
                        onClick={() => {
                          void toggleEstado(e);
                        }}
                      >
                        {e.estado === 'activo' ? 'Desactivar' : 'Activar'}
                      </Button>
                    </td>
                  </tr>
                ))}
                {empresas.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-500">
                      Aún no hay empresas registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="mb-3 text-lg font-semibold">Nueva empresa</h2>
          <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
            <Input label="Razón social" required {...register('razon_social')} />
            <Input label="Nombre comercial" {...register('nombre_comercial')} />
            <Input label="RUC" {...register('ruc')} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="País" defaultValue="Ecuador" {...register('pais')} />
              <Input label="Moneda" defaultValue="USD" {...register('moneda')} />
            </div>
            <Button type="submit" className="mt-2 w-full">
              Crear empresa
            </Button>
          </form>
        </div>
      </div>
    </DashboardShell>
  );
};

export default CompaniesPage;
