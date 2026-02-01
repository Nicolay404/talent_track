import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Camera,
  MapPin,
  History,
  CheckCircle,
  Loader2,
  AlertCircle,
  RefreshCw,
  UserCheck,
  Zap
} from "lucide-react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AttendanceService, { HistorialItem, AsistenciaRegistro } from "../../services/employee/attendance-real.service";
import { useAuth } from "../../context/AuthContext";
import DigitalClock from "../../components/common/DigitalClock";
import apiClient from "../../services/apiClient";


// Utilidad para formatear hora local desde UTC ISO String
const formatTimeLocal = (dateString: string | null | undefined, locale: string = 'es-EC') => {
  if (!dateString) return '--:--';
  // Parche por si la fecha viene con espacios en vez de T
  const safeDate = dateString.replace(' ', 'T');
  try {
    const date = new Date(safeDate);
    if (isNaN(date.getTime())) return '--:--';

    return date.toLocaleTimeString(locale, {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
  } catch { return '--:--'; }
};


type BannerKind = "success" | "error" | "info" | "warning";
type BannerState = { kind: BannerKind; title: string; description?: string };

function Banner({ kind, title, description, onClose }: BannerState & { onClose?: () => void }) {
  const cls = {
    info: "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-200",
    success: "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-900 dark:text-emerald-200",
    warning: "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-200",
    error: "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-200",
  }[kind];

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 shadow-sm animate-fade-in ${cls}`}>
      {kind === 'error' && <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />}
      {kind === 'success' && <CheckCircle className="h-5 w-5 mt-0.5 shrink-0" />}
      {kind === 'info' && <RefreshCw className="h-5 w-5 mt-0.5 shrink-0 animate-spin" />}
      {kind === 'warning' && <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />}

      <div className="min-w-0 flex-1">
        <p className="font-bold leading-6">{title}</p>
        {description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <AlertCircle className="h-4 w-4 rotate-45" />
        </button>
      ) : null}
    </div>
  );
}

export default function AttendancePage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const user = usuario;

  const [loading, setLoading] = useState(false);
  const [historyConfig, setHistoryConfig] = useState<{ loading: boolean; data: HistorialItem[] }>({
    loading: false,
    data: []
  });
  const [horario, setHorario] = useState<any>(null);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<string | null>(null);

  const [gpsLoading, setGpsLoading] = useState(true);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<File | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (user) loadHistory();
  }, [user]);

  useEffect(() => {
    if ("geolocation" in navigator) {
      const locationTimeout = setTimeout(() => {
        if (gpsLoading) {
          setGpsLoading(false);
          setBanner({ kind: "warning", title: t('attendancePage.gpsLowAccuracy'), description: t('attendancePage.gpsLowAccuracyDesc') });
        }
      }, 5000);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(locationTimeout);
          setLocation(pos);
          setGpsLoading(false);
        },
        (err) => {
          clearTimeout(locationTimeout);
          setGpsLoading(false);
          setBanner({
            kind: "error",
            title: t('attendancePage.gpsRequired'),
            description: t('attendancePage.gpsRequiredDesc'),
          });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
    return () => stopCameraInternal();
  }, []);

  const loadHistory = async () => {
    setHistoryConfig(prev => ({ ...prev, loading: true }));
    try {
      const empId = usuario?.empleado_id || "0";

      // Cargar historial y stats (turno)
      const [data, statsRes] = await Promise.all([
        AttendanceService.getHistorialReciente(empId as any),
        apiClient.get('/api/hr/dashboard/employee-stats/')
      ]);

      setHistoryConfig({ loading: false, data });
      if (statsRes.data?.horario) {
        setHorario(statsRes.data.horario);
      }

      if (data && data.length > 0) {
        // CORRECCIÃ“N: Usar fecha local en lugar de UTC para comparar con la jornada
        const hoy = new Date().toLocaleDateString('en-CA');
        const masReciente = data[0];
        const hasActiveSession = masReciente.fecha === hoy &&
          (!masReciente.hora_salida || masReciente.hora_salida === "Activo");

        setIsCheckingOut(hasActiveSession);
        setSessionStartTime(hasActiveSession ? masReciente.hora_entrada : null);
      }
    } catch (err) {
      setHistoryConfig(prev => ({ ...prev, loading: false }));
    }
  };

  const startCamera = async () => {
    try {
      setCameraLoading(true);
      setCapturedImage(null);
      setCapturedPreview(null);
      setBanner(null);

      stopCameraInternal();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      setCameraStream(stream);
      setIsCapturing(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.error(e));
        }
      }, 100);

    } catch (err: any) {
      setBanner({ kind: "error", title: t('attendancePage.cameraUnavailable'), description: t('attendancePage.cameraUnavailableDesc') });
      setIsCapturing(false);
    } finally {
      setCameraLoading(false);
    }
  };

  const stopCameraInternal = (streamToStop = cameraStream) => {
    if (streamToStop) {
      streamToStop.getTracks().forEach(track => track.stop());
    }
    if (streamToStop === cameraStream) {
      setCameraStream(null);
    }
  };

  const stopCamera = () => {
    stopCameraInternal();
    setIsCapturing(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      setCapturedImage(file);
      setCapturedPreview(URL.createObjectURL(blob));
      stopCamera();
    }, "image/jpeg", 0.8);
  };

  const handleRegister = async () => {
    if (gpsLoading) return;
    if (!capturedImage) {
      setBanner({ kind: "warning", title: t('attendancePage.photoRequired'), description: t('attendancePage.photoRequiredDesc') });
      return;
    }

    // Advertencia de turno
    if (!isCheckingOut && horario?.asignado && horario.estado_hoy !== 'trabajando') {
      if (!window.confirm(t('attendancePage.outOfScheduleWarning', { start: horario.entrada, end: horario.salida }))) {
        return;
      }
    }

    setLoading(true);
    try {
      const now = new Date();
      const empId = usuario?.empleado_id || "0";

      const payload: AsistenciaRegistro = {
        employee_id: empId as any,
        fecha: now.toISOString().split('T')[0],
        fecha_hora: now.toISOString(),
        gps_lat: location ? parseFloat(location.coords.latitude.toFixed(6)) : 0,
        gps_lng: location ? parseFloat(location.coords.longitude.toFixed(6)) : 0,
        imagen: capturedImage,
      };

      if (isCheckingOut) {
        await AttendanceService.registrarSalida(payload);
        setBanner({ kind: "success", title: t('attendancePage.checkoutSuccessTitle'), description: t('attendancePage.checkoutSuccessDesc') });
      } else {
        await AttendanceService.registrarEntrada(payload);
        setBanner({ kind: "success", title: t('attendancePage.checkinSuccessTitle'), description: t('attendancePage.checkinSuccessDesc') });
      }

      setCapturedImage(null);
      setCapturedPreview(null);
      await loadHistory();
    } catch (err: any) {
      const errorMsg = err.response?.data?.mensaje || err.response?.data?.error || t('attendancePage.syncError');
      const errorTitle = err.response?.status === 403 ? t('attendancePage.accessDenied') : t('attendancePage.connectionError');

      setBanner({
        kind: "error",
        title: errorTitle,
        description: errorMsg
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    try {
      setLoading(true);
      const empId = usuario?.empleado_id || "0";
      const response = await axios.get(`${axios.defaults.baseURL || 'http://localhost:8000'}/api/hr/asistencias/descargar-reporte/`, {
        params: { employee_id: empId },
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('tt_access')}`
        }
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reporte_asistencia_${usuario?.username || 'empleado'}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setBanner({ kind: "error", title: t('attendancePage.downloadError'), description: t('attendancePage.csvError') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl p-6 md:p-10 space-y-8 animate-fade-in bg-slate-50 dark:bg-slate-950 min-h-screen text-slate-900 dark:text-slate-100">
      {/* Notificaciones */}
      {banner && <Banner {...banner} onClose={() => setBanner(null)} />}

      {/* Header Estilizado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-red-600 p-2 rounded-lg text-white">
              <Zap size={20} />
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">{t('attendancePage.myAttendance')}</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 font-medium">
            {horario?.asignado
              ? `${t('attendancePage.shift')}: ${horario.nombre} (${horario.entrada} - ${horario.salida}). `
              : t('attendancePage.registerDaily')}
          </p>
          {horario?.asignado && (
            <p className={`text-sm font-bold mt-1 ${horario.estado_hoy === 'trabajando' ? 'text-emerald-600' :
              horario.estado_hoy === 'descanso' ? 'text-blue-600' : 'text-amber-600 animate-pulse'
              }`}>
              {horario.mensaje}
            </p>
          )}
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold shadow-sm transition-colors ${location ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500'
          }`}>
          <MapPin size={16} className={location ? 'animate-pulse' : ''} />
          {gpsLoading ? t('attendancePage.synchronizingGps') : location ? `${t('attendancePage.location')}: ${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}` : t('attendancePage.gpsDisabled')}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">

        {/* Panel Izquierdo: Biometría (Col 5) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden transition-all hover:shadow-md">
            <div className="p-6 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <UserCheck size={18} className="text-red-600" />
                {t('attendancePage.markAttendance')}
              </h3>
              {isCheckingOut && (
                <div className="flex flex-col items-end">
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">{t('attendancePage.since')}</span>
                  <span className="text-sm font-black text-blue-600 dark:text-blue-400">{formatTimeLocal(sessionStartTime, i18n.language)}</span>
                </div>
              )}
            </div>

            <div className="p-6">
              <DigitalClock />
              {/* Contenedor de Cámara Profesional */}
              <div className="relative group rounded-xl bg-slate-50 dark:bg-slate-950 aspect-video flex items-center justify-center border-2 border-slate-200 dark:border-slate-800 shadow-inner overflow-hidden">

                {loading || cameraLoading ? (
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-12 w-12 animate-spin text-blue-600 dark:text-blue-400 opacity-50" />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-widest uppercase">
                      {loading ? t('attendancePage.securingData') : t('attendancePage.startingLens')}
                    </span>
                  </div>
                ) : isCapturing ? (
                  <div className="relative w-full h-full">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
                    {/* Face Overlay Visual */}
                    <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none">
                      <div className="w-full h-full border-2 border-white/50 rounded-[20%] relative">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-64 border-2 border-dashed border-emerald-400/80 rounded-full animate-pulse" />
                      </div>
                    </div>
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                      <button onClick={stopCamera} className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-4 py-2 rounded-lg text-sm font-bold transition-all">
                        {t('attendancePage.cancel')}
                      </button>
                      <button onClick={capturePhoto} className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg transition-all scale-105 active:scale-95">
                        {t('attendancePage.identifyFace')}
                      </button>
                    </div>
                  </div>
                ) : capturedPreview ? (
                  <div className="relative w-full h-full">
                    <img src={capturedPreview} alt="Selfie" className="w-full h-full object-cover scale-x-[-1]" />
                    <div className="absolute top-4 right-4 bg-emerald-500 text-white p-1 rounded-full shadow-lg">
                      <CheckCircle size={20} />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-6 text-center px-10">
                    <div className="w-20 h-20 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-800 shadow-sm">
                      <Camera className="h-10 w-10 text-slate-300 dark:text-slate-600" />
                    </div>
                    <div>
                      <p className="text-slate-900 dark:text-slate-100 font-bold">{t('attendancePage.biometricCapture')}</p>
                      <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 leading-relaxed">{t('attendancePage.positionFace')}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Botones de Acción */}
              {!isCapturing && (
                <div className="mt-8 space-y-4">
                  {!capturedPreview ? (
                    <button
                      onClick={startCamera}
                      disabled={gpsLoading || loading}
                      className="w-full bg-slate-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 transition-all transform active:scale-[0.98] shadow-lg disabled:opacity-50 border border-transparent dark:border-slate-700"
                    >
                      <Camera size={20} />
                      {t('attendancePage.activateCamera')}
                    </button>
                  ) : (
                    <div className="flex gap-4">
                      <button onClick={() => startCamera()} className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 py-4 rounded-xl font-bold transition-all">
                        {t('attendancePage.repeat')}
                      </button>
                      <button
                        onClick={handleRegister}
                        disabled={loading}
                        className={`flex-[2] py-4 rounded-xl font-black text-white shadow-xl transition-all transform active:scale-95 flex items-center justify-center gap-3 ${isCheckingOut ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                          }`}
                      >
                        {loading ? <Loader2 className="animate-spin" /> : <UserCheck size={20} />}
                        {isCheckingOut ? t('attendancePage.registerExit') : t('attendancePage.registerEntry')}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>

          {/* Hint de Política */}
          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/30 rounded-xl flex gap-3 italic text-xs text-amber-800 dark:text-amber-400 leading-relaxed shadow-sm">
            <AlertCircle size={16} className="shrink-0 text-amber-500" />
            {t('attendancePage.geofenceWarning')}
          </div>
        </div>

        {/* Panel Derecho: Historial (Col 7) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-full min-h-[500px]">
            <div className="p-6 border-b border-slate-50 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <History size={18} className="text-slate-400 dark:text-slate-500" />
                {t('attendancePage.recentHistory')}
              </h3>
              <button onClick={loadHistory} className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 transition-colors p-1">
                <RefreshCw size={16} className={historyConfig.loading ? 'animate-spin' : ''} />
              </button>
            </div>

            <div className="flex-1 overflow-x-auto">
              {historyConfig.loading && historyConfig.data.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-400 dark:text-slate-500">
                  <Loader2 className="animate-spin" size={32} />
                  <p className="text-sm font-medium">{t('attendancePage.searchingRecords')}</p>
                </div>
              ) : historyConfig.data.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-300 dark:text-slate-600 py-20">
                  <History size={48} className="opacity-20" />
                  <p className="text-sm font-medium font-mono tracking-widest">{t('attendancePage.noData')}</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-slate-800/50 text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800">
                      <th className="px-6 py-4">{t('attendancePage.date')}</th>
                      <th className="px-6 py-4">{t('attendancePage.entry')}</th>
                      <th className="px-6 py-4">{t('attendancePage.exit')}</th>
                      <th className="px-6 py-4">{t('attendancePage.totalHours')}</th>
                      <th className="px-6 py-4">{t('attendancePage.status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                    {historyConfig.data.map((item, idx) => {
                      const workedHours = Number(item.horas_trabajadas || 0);
                      const isComplete = workedHours >= 8;

                      return (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors text-sm group">
                          <td className="px-6 py-4 font-bold text-slate-700 dark:text-slate-300">{item.fecha}</td>
                          <td className="px-6 py-4 font-medium text-slate-600 dark:text-slate-400">
                            {item.hora_entrada
                              ? new Date(item.hora_entrada).toLocaleTimeString(i18n.language, {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                                hour12: false
                              })
                              : '--:--'}
                          </td>
                          <td className="px-6 py-4 font-medium text-slate-600 dark:text-slate-400">
                            {item.hora_salida === "Activo" ? (
                              <span className="text-blue-600 dark:text-blue-400 animate-pulse font-black">{t('attendancePage.inProgress')}</span>
                            ) : item.hora_salida
                              ? new Date(item.hora_salida).toLocaleTimeString(i18n.language, {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                                hour12: false
                              })
                              : '--:--'}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-black ring-1 ring-inset ${isComplete
                              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 ring-emerald-700/10'
                              : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 ring-red-700/10'
                              }`}>
                              {item.horas_trabajadas || "--"}h
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${isComplete ? 'bg-emerald-500' : 'bg-amber-400 opacity-50'}`} />
                              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">
                                {isComplete ? t('attendancePage.completed') : t('attendancePage.pending')}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="p-4 bg-slate-50/50 dark:bg-slate-800/50 border-t border-slate-50 dark:border-slate-800 text-center">
              <button onClick={handleDownloadReport} className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors underline underline-offset-4">
                {t('attendancePage.downloadReport')}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
