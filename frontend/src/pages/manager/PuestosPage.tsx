import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Search, Edit2, Trash2, Loader2, Save, X } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import puestosService, { Puesto } from '../../services/puestos.service';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';

const HIERARCHY_WEIGHTS: Record<string, number> = {
    [UserRole.SUPER_ADMIN]: 100,
    [UserRole.HR_ADMIN]: 80,
    [UserRole.AUDITOR]: 70,
    [UserRole.MANAGER]: 60,
    [UserRole.EMPLOYEE]: 20,
};

const ALL_ROLES = [
    { value: UserRole.HR_ADMIN, label: '💼 Admin RRHH (Administración total)', icon: '💼' },
    { value: UserRole.AUDITOR, label: '🔍 Auditor (Revisión/Cumplimiento)', icon: '🔍' },
    { value: UserRole.MANAGER, label: '⭐ Manager (Gestión de Equipos)', icon: '⭐' },
    { value: UserRole.EMPLOYEE, label: '🛡️ Empleado (Acceso Estándar)', icon: '🛡️' },
];

const PuestosPage: React.FC = () => {
    const { usuario: currentUser } = useAuth();
    const [puestos, setPuestos] = useState<Puesto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editando, setEditando] = useState<Puesto | null>(null);
    const [formulario, setFormulario] = useState({
        nombre: '',
        descripcion: '',
        nivel: '',
        salario_referencial: 0,
        rol_asociado: 'empleado'
    });

    // Determinar rol máximo del usuario actual
    const userMaxRole = currentUser?.roles?.reduce((max, role) => {
        const roleName = typeof role === 'string' ? role : role.nombre;
        const weight = HIERARCHY_WEIGHTS[roleName as keyof typeof HIERARCHY_WEIGHTS] || 0;
        return weight > max ? weight : max;
    }, 0) || 0;

    // Determinar qué roles puede gestionar el usuario actual
    const availableRoles = ALL_ROLES.filter(r => {
        const isHrAdmin = userMaxRole === HIERARCHY_WEIGHTS[UserRole.HR_ADMIN];
        // Un Administrador RRHH no puede crear cargos para Auditores ni otros Admins RRHH
        if (isHrAdmin) {
            return HIERARCHY_WEIGHTS[r.value] < HIERARCHY_WEIGHTS[UserRole.AUDITOR];
        }
        // Super Admin puede crear cargos de nivel inferior
        return HIERARCHY_WEIGHTS[r.value] < userMaxRole;
    });

    useEffect(() => {
        cargarPuestos();
    }, []);

    const cargarPuestos = async () => {
        try {
            setCargando(true);
            const data = await puestosService.listarPuestos();
            setPuestos(data);
        } catch (error) {
            toast.error("Error al cargar los cargos");
        } finally {
            setCargando(false);
        }
    };

    const handleSave = async () => {
        try {
            if (editando) {
                await puestosService.actualizarPuesto(editando.id, formulario);
                toast.success("Cargo actualizado");
            } else {
                await puestosService.crearPuesto(formulario);
                toast.success("Cargo creado exitosamente");
            }
            setModalAbierto(false);
            setEditando(null);
            cargarPuestos();
        } catch (error: any) {
            const mensaje = error.response?.data?.detail || error.response?.data?.error || "Error al guardar el cargo";
            toast.error(mensaje);
        }
    };

    const abrirEditar = (puesto: Puesto) => {
        setEditando(puesto);
        setFormulario({
            nombre: puesto.nombre,
            descripcion: puesto.descripcion || '',
            nivel: puesto.nivel || '',
            salario_referencial: puesto.salario_referencial || 0,
            rol_asociado: puesto.rol_asociado || 'empleado'
        });
        setModalAbierto(true);
    };

    const puestosFiltrados = puestos.filter(p => 
        p.nombre.toLowerCase().includes(busqueda.toLowerCase())
    );

    return (
        <div className="animate-fade-in space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
                        <Briefcase className="text-brand-600" size={32} />
                        Gestión de Cargos (Puestos)
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-2">
                        Administra los roles operativos de tu unidad organizativa.
                    </p>
                </div>
                <Button 
                    onClick={() => { 
                        setEditando(null); 
                        setFormulario({
                            nombre:'', 
                            descripcion:'', 
                            nivel:'', 
                            salario_referencial:0, 
                            rol_asociado: availableRoles[0]?.value || 'empleado'
                        }); 
                        setModalAbierto(true); 
                    }} 
                    className="gap-2"
                    disabled={availableRoles.length === 0}
                >
                    <Plus size={20} /> Nuevo Cargo
                </Button>
            </div>

            <Card>
                <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                        <input
                            type="text"
                            placeholder="Buscar cargos..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-brand-500"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs uppercase font-bold">
                            <tr>
                                <th className="px-6 py-4">Cargo</th>
                                <th className="px-6 py-4">Nivel / Rol</th>
                                <th className="px-6 py-4 font-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {cargando ? (
                                <tr>
                                    <td colSpan={3} className="px-6 py-10 text-center"><Loader2 className="animate-spin mx-auto text-slate-400" /></td>
                                </tr>
                            ) : puestosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-6 py-10 text-center text-slate-400">No se encontraron cargos.</td>
                                </tr>
                            ) : (
                                puestosFiltrados.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-semibold text-slate-800 dark:text-slate-200">{p.nombre}</div>
                                            <div className="text-xs text-slate-400 line-clamp-1">{p.descripcion}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm text-slate-600 dark:text-slate-400">{p.nivel || 'N/A'}</div>
                                            <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                                {p.rol_asociado || 'empleado'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex gap-2">
                                                <button onClick={() => abrirEditar(p)} className="p-2 text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={18} /></button>
                                                <button onClick={async () => { if(confirm("¿Eliminar?")) { await puestosService.eliminarPuesto(p.id); cargarPuestos(); } }} className="p-2 text-slate-400 hover:text-red-600 transition-colors"><Trash2 size={18} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Modal Simple */}
            {modalAbierto && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-lg animate-fade-in shadow-2xl">
                        <div className="p-6">
                            <h2 className="text-xl font-bold mb-6">{editando ? 'Editar Cargo' : 'Nuevo Cargo'}</h2>
                            <div className="space-y-4">
                                <Input label="Nombre del Cargo" value={formulario.nombre} onChange={(e) => setFormulario({...formulario, nombre: e.target.value})} required />
                                <div>
                                    <label className="block text-sm font-medium mb-1">Descripción</label>
                                    <textarea className="w-full rounded-lg border dark:border-slate-700 bg-transparent p-3 outline-none focus:ring-2 focus:ring-brand-500" rows={3} value={formulario.descripcion} onChange={(e) => setFormulario({...formulario, descripcion: e.target.value})} />
                                </div>
                                <div className="p-3 bg-brand-50 dark:bg-brand-900/10 border border-brand-100 dark:border-brand-800/30 rounded-lg">
                                    <label className="block text-xs font-bold text-brand-600 dark:text-brand-400 uppercase mb-2">Rol de Sistema Vinculado</label>
                                    <select 
                                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md p-2 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                                        value={formulario.rol_asociado}
                                        onChange={(e) => setFormulario({...formulario, rol_asociado: e.target.value})}
                                    >
                                        {availableRoles.length > 0 ? (
                                            availableRoles.map(role => (
                                                <option key={role.value} value={role.value}>
                                                    {role.label}
                                                </option>
                                            ))
                                        ) : (
                                            <option value="">No tienes permisos para crear cargos</option>
                                        )}
                                    </select>
                                    <p className="text-[10px] text-slate-500 mt-1 italic">
                                        Solo puedes gestionar cargos de nivel inferior al tuyo.
                                    </p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <Input label="Nivel" value={formulario.nivel} onChange={(e) => setFormulario({...formulario, nivel: e.target.value})} />
                                    <Input label="Salario Ref." type="number" value={formulario.salario_referencial} onChange={(e) => setFormulario({...formulario, salario_referencial: Number(e.target.value)})} />
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t dark:border-slate-800">
                                <button onClick={() => setModalAbierto(false)} className="px-4 py-2 text-slate-500 hover:text-slate-700">Cancelar</button>
                                <Button onClick={handleSave} className="gap-2">
                                    <Save size={18} /> {editando ? 'Actualizar' : 'Guardar Cargo'}
                                </Button>
                            </div>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
};

export default PuestosPage;
