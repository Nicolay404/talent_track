import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  FileText, Calendar, PlusCircle, History,
  CheckCircle, XCircle, Clock, Loader2, UploadCloud, AlertCircle
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import requestsService, { Solicitud } from "../../services/employee/requests.service";
import Modal from "../../components/ui/Modal";

export default function RequestsPage() {
  const { t } = useTranslation();
  const { usuario } = useAuth();

  const [activeTab, setActiveTab] = useState<"new" | "history">("new");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [history, setHistory] = useState<Solicitud[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  // Estado para el modal de detalle
  const [selectedRequest, setSelectedRequest] = useState<Solicitud | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [summary, setSummary] = useState({ vacationDays: 15, daysTaken: 0, inProcess: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    tipo_solicitud: "vacation", // vacation, sickLeave, personal, other
    fecha_inicio: "",
    fecha_fin: "",
    motivo: "",
    archivo: null as File | null
  });

  // Filtros de Historial
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState("");

  // Cargar historial al iniciar
  useEffect(() => {
    fetchRequests();
    fetchSummary();
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const data = await requestsService.getMyRequests();
      setHistory(data);
    } catch (error) {
      console.error("Error fetching requests:", error);
      setMessage({ type: 'error', text: t('employeeRequests.messages.errorLoading') });
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const data = await requestsService.getSummary();
      setSummary(data);
    } catch (e) {
      console.error("Error loading summary", e);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, archivo: e.target.files![0] }));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFormData(prev => ({ ...prev, archivo: e.dataTransfer.files[0] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    // Validación básica de fechas
    const start = new Date(formData.fecha_inicio);
    const end = new Date(formData.fecha_fin);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (end < start) {
      setMessage({ type: 'error', text: t('employeeRequests.messages.dateError') });
      return;
    }

    if (start < today) {
      setMessage({ type: 'error', text: t('employeeRequests.messages.pastDateError') });
      return;
    }

    setSending(true);
    try {
      await requestsService.createRequest(formData);
      setMessage({ type: 'success', text: t('employeeRequests.messages.success') });
      setFormData({ tipo_solicitud: "vacation", fecha_inicio: "", fecha_fin: "", motivo: "", archivo: null });
      if (fileInputRef.current) fileInputRef.current.value = '';

      // Recargar historial y saldo real
      await fetchRequests();
      await fetchSummary();

      setTimeout(() => setActiveTab("history"), 2000); // Ir al historial automáticamente
    } catch (error) {
      console.error("Error creating request:", error);
      setMessage({ type: 'error', text: t('employeeRequests.messages.error') });
    } finally {
      setSending(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDIENTE: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
      APROBADO: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
      RECHAZADO: "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800",
    };
    const labels: Record<string, string> = {
      PENDIENTE: t('employeeRequests.status.PENDING'),
      APROBADO: t('employeeRequests.status.APPROVED'),
      RECHAZADO: t('employeeRequests.status.REJECTED'),
    };

    return <span className={`px-2 py-1 rounded-full text-xs font-bold border ${styles[status] || styles.PENDIENTE}`}>{labels[status] || status}</span>;
  };

  // Helper para traducir tipos de solicitud
  const getRequestTypeName = (type: string) => {
    const types: Record<string, string> = {
      vacation: t('employeeRequests.form.types.vacation'),
      sickLeave: t('employeeRequests.form.types.sickLeave'),
      personal: t('employeeRequests.form.types.personal'),
      other: t('employeeRequests.form.types.other')
    };
    return types[type] || type;
  };

  return (
    <div className="mx-auto max-w-5xl p-6 space-y-8 animate-fade-in text-slate-900 dark:text-slate-100 min-h-screen">

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <FileText className="text-red-600" />
            {t('employeeRequests.title')}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{t('employeeRequests.subtitle')}</p>
        </div>

        {/* Tabs de Navegación */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab("new")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'new' ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 shadow-sm font-bold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            {t('employeeRequests.tabs.new')}
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'history' ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 shadow-sm font-bold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            {t('employeeRequests.tabs.history')}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">

        {/* Columna Izquierda: Saldos (Resumen) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-4">{t('employeeRequests.balances.title')}</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('employeeRequests.balances.vacationDays')}</span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{summary.vacationDays}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('employeeRequests.balances.daysTaken')}</span>
                <span className="text-xl font-bold text-slate-400 dark:text-slate-500">{summary.daysTaken}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('employeeRequests.balances.inProcess')}</span>
                <span className="text-xl font-bold text-amber-500 dark:text-amber-400">{summary.inProcess}</span>
              </div>
            </div>
          </div>

          {/* Hint */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800 flex gap-3">
            <AlertCircle className="text-blue-600 dark:text-blue-400 shrink-0 h-5 w-5" />
            <p className="text-xs text-blue-800 dark:text-blue-200 leading-relaxed">
              {t('employeeRequests.hint')}
            </p>
          </div>
        </div>

        {/* Columna Derecha: Formulario o Historial */}
        <div className="lg:col-span-2">

          {activeTab === "new" && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">{t('employeeRequests.form.title')}</h2>

              {message && (
                <div className={`mb-6 p-4 rounded-lg flex items-center gap-2 text-sm font-medium ${message.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400'}`}>
                  {message.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
                  {message.text}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">

                {/* Tipo de Solicitud */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">{t('employeeRequests.form.type')}</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {['vacation', 'sickLeave', 'personal', 'other'].map((type) => (
                      <button
                        type="button"
                        key={type}
                        onClick={() => setFormData({ ...formData, tipo_solicitud: type })}
                        className={`p-3 text-sm rounded-lg border transition-all text-center ${formData.tipo_solicitud === type
                            ? 'border-red-600 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 font-bold ring-1 ring-red-600'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400'
                          }`}
                      >
                        {getRequestTypeName(type)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fechas */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">{t('employeeRequests.form.startDate')}</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 text-slate-400 dark:text-slate-500 h-5 w-5" />
                      <input
                        type="date"
                        name="fecha_inicio"
                        required
                        value={formData.fecha_inicio}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">{t('employeeRequests.form.endDate')}</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 text-slate-400 dark:text-slate-500 h-5 w-5" />
                      <input
                        type="date"
                        name="fecha_fin"
                        required
                        value={formData.fecha_fin}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Motivo */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">{t('employeeRequests.form.reason')}</label>
                  <textarea
                    name="motivo"
                    rows={3}
                    required
                    placeholder={t('employeeRequests.form.reasonPlaceholder')}
                    value={formData.motivo}
                    onChange={handleInputChange}
                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all resize-none"
                  />
                </div>

                {/* Adjuntos */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">{t('employeeRequests.form.attachments')}</label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center transition-all cursor-pointer ${isDragging ? 'border-red-500 bg-red-50 dark:bg-red-500/10' : ''
                      } ${formData.archivo
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                  >
                    {formData.archivo ? (
                      <>
                        <CheckCircle className="h-8 w-8 mb-2" />
                        <span className="text-sm font-medium">{formData.archivo.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData({ ...formData, archivo: null });
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="mt-2 text-xs text-red-500 hover:underline"
                        >
                          {t('common.delete')}
                        </button>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-8 w-8 mb-2" />
                        <span className="text-xs">{t('employeeRequests.form.uploadText')}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-3 rounded-xl font-bold hover:bg-black dark:hover:bg-white transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {sending ? <Loader2 className="animate-spin" /> : <PlusCircle size={20} />}
                  {sending ? t('employeeRequests.form.processing') : t('employeeRequests.form.submit')}
                </button>

              </form>
            </div>
          )}

          {activeTab === "history" && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-in">
              <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{t('employeeRequests.history.title')}</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="text-xs bg-slate-50 dark:bg-slate-800 border-none rounded-lg p-2 outline-none appearance-none cursor-pointer pr-8"
                  >
                    <option value="all">Todos los estados</option>
                    <option value="PENDIENTE">Pendientes</option>
                    <option value="APROBADO">Aprobados</option>
                    <option value="RECHAZADO">Rechazados</option>
                  </select>
                  <div className="relative">
                    <Calendar className="absolute left-2 top-2 h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={filterDate}
                      onChange={(e) => setFilterDate(e.target.value)}
                      className="text-xs bg-slate-50 dark:bg-slate-800 border-none rounded-lg p-2 pl-8 outline-none cursor-pointer"
                    />
                  </div>
                  {(filterStatus !== 'all' || filterDate) && (
                    <button
                      onClick={() => { setFilterStatus('all'); setFilterDate(''); }}
                      className="text-[10px] uppercase font-bold text-red-500 hover:underline"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-slate-400 dark:text-slate-500" /></div>
              ) : history.length === 0 ? (
                <div className="p-10 text-center text-slate-400 dark:text-slate-500">
                  <History className="h-10 w-10 mx-auto mb-3 opacity-20" />
                  <p>{t('employeeRequests.history.empty')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400 font-bold">
                      <tr>
                        <th className="px-6 py-4">{t('employeeRequests.history.table.type')}</th>
                        <th className="px-6 py-4">{t('employeeRequests.history.table.period')}</th>
                        <th className="px-6 py-4">{t('employeeRequests.history.table.status')}</th>
                        <th className="px-6 py-4 text-right">{t('employeeRequests.history.table.action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                      {history
                        .filter(req => filterStatus === 'all' || (req.estado && req.estado.toUpperCase() === filterStatus.toUpperCase()))
                        .filter(req => !filterDate || (req.fecha_inicio && req.fecha_inicio.includes(filterDate)) || (req.fecha_fin && req.fecha_fin.includes(filterDate)))
                        .map((req) => (
                        <tr key={req.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors text-sm">
                          <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">
                            {getRequestTypeName(req.tipo_solicitud)}
                          </td>
                          <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                            <div className="flex flex-col">
                              <span>{req.fecha_inicio} <span className="text-slate-300 dark:text-slate-600 mx-1">→</span> {req.fecha_fin}</span>
                              <span className="text-xs text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                                <Clock size={10} /> {req.created_at}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {getStatusBadge(req.estado)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-3">
                              {req.estado === 'RECHAZADO' && (
                                <button
                                  onClick={async () => {
                                    if (window.confirm(t('employeeRequests.messages.escalateConfirm'))) {
                                      try {
                                        await requestsService.escalateRequest(req.id);
                                        fetchRequests();
                                        setMessage({ type: 'success', text: t('employeeRequests.messages.escalateSuccess') });
                                      } catch (e) {
                                        setMessage({ type: 'error', text: t('employeeRequests.messages.escalateError') });
                                      }
                                    }
                                  }}
                                  className="bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 px-3 py-1 rounded-lg text-xs font-bold hover:bg-orange-200 dark:hover:bg-orange-500/30 transition-all"
                                >
                                  {t('employeeRequests.history.actions.escalate')}
                                </button>
                              )}
                              <button 
                                onClick={() => {
                                  setSelectedRequest(req);
                                  setIsModalOpen(true);
                                }}
                                className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 text-xs font-bold underline"
                              >
                                {t('employeeRequests.history.actions.viewDetail')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* Modal de Detalle */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedRequest(null);
        }}
        title={t('employeeRequests.detail.title')}
        size="md"
      >
        {selectedRequest && (
          <div className="space-y-6 py-2">
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">{t('employeeRequests.history.table.type')}</p>
                <p className="text-lg font-bold text-slate-800 dark:text-white">{getRequestTypeName(selectedRequest.tipo_solicitud)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">{t('employeeRequests.history.table.status')}</p>
                <div className="mt-1">{getStatusBadge(selectedRequest.estado)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                  <Calendar size={12} /> {t('employeeRequests.form.startDate')}
                </p>
                <p className="font-medium text-slate-800 dark:text-slate-200">{selectedRequest.fecha_inicio}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                  <Calendar size={12} /> {t('employeeRequests.form.endDate')}
                </p>
                <p className="font-medium text-slate-800 dark:text-slate-200">{selectedRequest.fecha_fin}</p>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mb-2">{t('employeeRequests.form.reason')}</p>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-slate-100 dark:border-slate-800 italic text-slate-700 dark:text-slate-300">
                "{selectedRequest.motivo || t('employeeRequests.detail.noReason')}"
              </div>
            </div>

            {selectedRequest.comentarios_gestion && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mb-2">Comentarios del Manager</p>
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800/50 text-amber-900 dark:text-amber-200">
                  {selectedRequest.comentarios_gestion}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg font-bold hover:opacity-90 transition-all text-sm"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}