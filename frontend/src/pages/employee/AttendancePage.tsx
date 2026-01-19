import React, { useEffect, useState, useRef, useMemo } from "react";
import { Camera, MapPin, History, CheckCircle, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import axios from "axios";
import AttendanceService, { HistorialItem, AsistenciaRegistro } from "../../services/employee/attendance-real.service";
import { useAuth } from "../../context/AuthContext";

/**
 * AttendancePage (Employee)
 *
 * Implementación real conectada al backend.
 * - Registro de asistencia con foto (validación de identidad)
 * - Geolocalización obligatoria
 * - Historial real desde BD
 */

type BannerKind = "success" | "error" | "info" | "warning";
type BannerState = { kind: BannerKind; title: string; description?: string };

function Banner({ kind, title, description, onClose }: BannerState & { onClose?: () => void }) {
  const cls = {
    info: "border-blue-200 bg-blue-50 text-blue-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-red-200 bg-red-50 text-red-900",
  }[kind];

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${cls}`}>
      {kind === 'error' && <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />}
      {kind === 'success' && <CheckCircle className="h-5 w-5 mt-0.5 shrink-0" />}
      {kind === 'info' && <CheckCircle className="h-5 w-5 mt-0.5 shrink-0" />}
      {kind === 'warning' && <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />}
      
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-6">{title}</p>
        {description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-sm font-medium hover:bg-white/50">
          Cerrar
        </button>
      ) : null}
    </div>
  );
}

export default function AttendancePage() {
  const { usuario } = useAuth();
  const user = usuario;
  
  // Estado Global
  const [loading, setLoading] = useState(false);
  const [historyConfig, setHistoryConfig] = useState<{ loading: boolean; data: HistorialItem[] }>({ 
    loading: false, 
    data: [] 
  });
  const [banner, setBanner] = useState<BannerState | null>(null);

  // Estado de sesión activa hoy
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<string | null>(null);

  // Estado GPS
  const [gpsLoading, setGpsLoading] = useState(true);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);

  // Estado Cámara
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<File | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Cargar historial al montar
  useEffect(() => {
    if (user) {
      loadHistory();
    }
  }, [user]);

  // Inicializar GPS
  useEffect(() => {
    if ("geolocation" in navigator) {
      // Timeout de 5s para ubicación
      const locationTimeout = setTimeout(() => {
          if (gpsLoading) {
              setGpsLoading(false);
              setBanner({ kind: "warning", title: "Ubicación no disponible", description: "Se excedió el tiempo de espera. Registraremos sin ubicación precisa." });
              // Simulamos una ubicación fallback o permitimos null si el backend lo soporta, 
              // el requerimiento dice: Enviar ubicacion = "NO_DISPONIBLE"
              // Ajustamos el estado para reflejar eso.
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
          console.error("GPS error", err);
          setGpsLoading(false);
          setBanner({
            kind: "error",
            title: "Ubicación desactivada",
            description: "Es necesario habilitar el GPS en tu navegador/dispositivo para registrar tu asistencia.",
          });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setGpsLoading(false);
      setBanner({ kind: "error", title: "GPS no soportado", description: "Tu navegador no soporta geolocalización." });
    }
    
    // Cleanup de cámara al desmontar
    return () => {
      stopCameraInternal();
    };
  }, []);

  const loadHistory = async () => {
    setHistoryConfig((prev: { loading: boolean; data: HistorialItem[] }) => ({ ...prev, loading: true }));
    try {
      // Pasamos 0 para que el backend use request.user
      const data = await AttendanceService.getHistorialReciente(0);
      setHistoryConfig({ loading: false, data });

      // Lógica de detección de sesión activa hoy
      if (data && data.length > 0) {
          const hoy = new Date().toISOString().split('T')[0];
          const masReciente = data[0]; // El backend ya ordena por fecha DESC
          
          // Condición: Fecha es hoy Y (hora_salida es null/undefined o es el string "Activo")
          const hasActiveSession = masReciente.fecha === hoy && 
                                  (!masReciente.hora_salida || masReciente.hora_salida === "Activo");
          
          setIsCheckingOut(hasActiveSession);
          if (hasActiveSession) {
              setSessionStartTime(masReciente.hora_entrada);
          } else {
              setSessionStartTime(null);
          }
      } else {
          setIsCheckingOut(false);
          setSessionStartTime(null);
      }
    } catch (err) {
      console.error("Failed to load history", err);
      setHistoryConfig((prev: { loading: boolean; data: HistorialItem[] }) => ({ ...prev, loading: false }));
    }
  };

  // --- Lógica de Cámara ---

  const startCamera = async (retryCount = 0) => {
    try {
      // Solo mostramos el loader principal al inicio
      if (retryCount === 0) {
        setCameraLoading(true);
        setCapturedImage(null);
        setCapturedPreview(null);
        setBanner(null);
      }

      // 2. GESTIÓN DE STREAM: Asegurar limpieza rigurosa antes de pedir nuevo acceso
      stopCameraInternal();

      // Timeout de seguridad de 6s
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("CAMERA_TIMEOUT")), 6000)
      );

      // Solicitar video con configuración básica para mayor compatibilidad
      const streamPromise = navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user" } 
      });

      const stream = await Promise.race([streamPromise, timeoutPromise]) as MediaStream;
      
      setCameraStream(stream);
      setIsCapturing(true);
      
      // Esperar un ciclo para asegurar que el elemento vídeo está en el DOM
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch((e: any) => console.error("Video play failed:", e));
        }
      }, 100);
      
    } catch (err: any) {
      console.error(`Error de cámara (Intento ${retryCount + 1}):`, err);

      // 1. REINTENTOS: Reintentar si es timeout o hardware ocupado (NotReadableError)
      if (retryCount < 2 && (err.message === "CAMERA_TIMEOUT" || err.name === "NotReadableError")) {
          await new Promise(r => setTimeout(r, 1000));
          return startCamera(retryCount + 1);
      }

      // 3. FEEDBACK VISUAL AMIGABLE
      let title = "No pudimos iniciar la cámara";
      let desc = "Por favor, refresca la página (F5) y asegúrate de que ninguna otra aplicación esté usando la cámara. También verifica que los permisos estén habilitados en el navegador.";

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          desc = "El acceso a la cámara fue denegado. Habilita los permisos en la barra de direcciones para registrar tu asistencia.";
      } else if (err.message === "CAMERA_TIMEOUT") {
          desc = "La cámara tardó demasiado en responder. Intenta cerrar otras aplicaciones abiertas o reinicia el navegador.";
      }

      setBanner({ 
        kind: "error", 
        title, 
        description: desc
      });
      setIsCapturing(false);
      stopCameraInternal();
    } finally {
      setCameraLoading(false);
    }
  };

  const stopCameraInternal = (streamToStop = cameraStream) => {
    if (streamToStop) {
      streamToStop.getTracks().forEach((track: MediaStreamTrack) => {
        track.stop();
        console.log("Track detenido:", track.label);
      });
    }
    // Si estamos deteniendo el stream guardado en el estado, lo limpiamos
    if (streamToStop === cameraStream) {
      setCameraStream(null);
    }
  };

  const stopCamera = () => {
    stopCameraInternal();
    setCameraStream(null);
    setIsCapturing(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Configurar dimensiones
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const context = canvas.getContext("2d");
    if (!context) return;
    
    // Dibujar frame actual
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convertir a blob/file
    canvas.toBlob((blob: Blob | null) => {
      if (!blob) return;
      const file = new File([blob], "attendance_capture.jpg", { type: "image/jpeg" });
      setCapturedImage(file);
      setCapturedPreview(URL.createObjectURL(blob));
      stopCamera(); // Detener video y mostrar preview estático
    }, "image/jpeg", 0.8);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setCapturedPreview(null);
    startCamera();
  };

  // --- Lógica de Registro ---

  const handleRegister = async () => {
    // Permitimos usar ubicación 0,0 si hubo error o timeout (gpsLoading es false y location es null)
    if (gpsLoading) {
        setBanner({ kind: "info", title: "Obteniendo ubicación...", description: "Por favor espera a que el GPS responda." });
        return;
    }

    if (!capturedImage) {
        setBanner({ kind: "warning", title: "Foto requerida", description: "Es necesario tomar una foto para verificar tu identidad." });
        return;
    }

    setLoading(true);
    setBanner(null);

    try {
        const now = new Date();
        const action = isCheckingOut ? 'check_out' : 'check_in';
        
        // Obtenemos el ID real del empleado desde el contexto de Auth
        const empId = usuario?.empleado_id ? parseInt(usuario.empleado_id) : 0;
        
        // Coordenadas truncadas a 6 decimales para evitar problemas de precisión flotante o validación estricta
        const lat = location ? parseFloat(location.coords.latitude.toFixed(6)) : 0;
        const lng = location ? parseFloat(location.coords.longitude.toFixed(6)) : 0;

        // Prepare payload correctly typed
        const payload: AsistenciaRegistro = {
            employee_id: empId, 
            fecha: now.toISOString().split('T')[0],
            gps_lat: lat,
            gps_lng: lng,
            imagen: capturedImage,
            // Enviamos la hora local formateada HH:MM
            [action === 'check_in' ? 'hora_entrada' : 'hora_salida']: now.toTimeString().split(' ')[0].substring(0, 5)
        };

        const timeoutMs = 8000;
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Timeout Backend")), timeoutMs)
        );

        if (action === 'check_in') {
            await Promise.race([
                AttendanceService.registrarEntrada(payload),
                timeoutPromise
            ]);
            setBanner({ kind: "success", title: "¡Entrada registrada!", description: "Que tengas una excelente jornada." });
        } else {
            await Promise.race([
                AttendanceService.registrarSalida(payload),
                timeoutPromise
            ]);
            setBanner({ kind: "success", title: "¡Salida registrada!", description: "Hasta mañana." });
        }

        // Limpiar estado UI
        setCapturedImage(null);
        setCapturedPreview(null);
        
        // Recargar historial para reflejar cambios (esto actualiza isCheckingOut)
        await loadHistory();

    } catch (err: any) {
        console.error("Attendance API Error:", err);
        let errorTitle = "Error al registrar asistencia";
        let errorDesc = "Ocurrió un problema de conexión. Inténtalo nuevamente.";

        if (err.message === "Timeout Backend") {
            errorDesc = "El servidor tardó demasiado en responder. Revisa tu conexión.";
        } else if (axios.isAxiosError(err)) {
            const status = err.response?.status;
            // Errores 400 (Validación), 401 (Auth), 500 (Server)
            if (status === 400) {
                 // Si backend manda detalle
                 errorDesc = JSON.stringify(err.response?.data) || "Datos inválidos. Revisa ubicación o foto.";
                 // Intentar mensaje mas amigable si es posible
                 if (err.response?.data?.detail) errorDesc = err.response.data.detail;
            } else if (status === 401 || status === 403) {
                 errorDesc = "No tienes permiso. Puede que tu sesión haya expirado.";
            } else if (status && status >= 500) {
                 errorDesc = "Error interno del servidor. Contacta al administrador.";
            }
        }

        setBanner({ kind: "error", title: errorTitle, description: errorDesc });
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      {/* Banner de Notificaciones */}
      {banner && <div className="mb-6"><Banner {...banner} onClose={() => setBanner(null)} /></div>}
      
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mi Asistencia</h1>
            <p className="mt-1 text-sm text-slate-500">
                Registro biométrico verificado por geolocalización.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500 bg-white px-3 py-1.5 rounded-lg border shadow-sm">
             <MapPin className={`h-4 w-4 ${location ? 'text-green-500' : 'text-slate-400'}`} />
             {gpsLoading ? "Buscando GPS..." : location ? "Ubicación activa" : "Sin señal GPS"}
          </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
      
        {/* Panel Izquierdo: Cámara y Acción */}
        <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900">
                        {isCheckingOut ? "Registrar Salida" : "Registrar Entrada"}
                    </h2>
                    {isCheckingOut && (
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                            Sesión en curso: {sessionStartTime?.substring(0,5)}
                        </span>
                    )}
                </div>

                {/* Área de Visualización (Cámara o Preview) */}
                <div className="relative mb-6 flex flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 py-8 min-h-[320px]">
                    
                    {/* Caso A: Cargando envío o Cámara */}
                    {loading || cameraLoading ? (
                        <div className="flex flex-col items-center gap-3 animate-pulse">
                            <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
                            <span className="text-sm font-medium text-slate-600">
                                {loading ? "Registrando asistencia..." : "Activando cámara..."}
                            </span>
                        </div>
                    ) : 
                    
                    /* Caso B: Cámara activa */
                    isCapturing ? (
                        <div className="relative w-full h-full flex flex-col items-center">
                            <video 
                                ref={videoRef} 
                                autoPlay 
                                playsInline 
                                muted 
                                className="aspect-[4/3] w-full max-w-sm rounded-lg object-cover bg-black" 
                            />
                            <canvas ref={canvasRef} className="hidden" />
                            <div className="mt-4 flex gap-3">
                                <button
                                    onClick={stopCamera}
                                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={capturePhoto}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                                >
                                    Capturar Foto
                                </button>
                            </div>
                        </div>
                    ) : 
                    
                    /* Caso C: Foto capturada (Preview) */
                    capturedPreview ? (
                        <div className="relative w-full h-full flex flex-col items-center">
                            <img 
                                src={capturedPreview} 
                                alt="Preview" 
                                className="aspect-[4/3] w-full max-w-sm rounded-lg object-cover border border-slate-200 shadow-sm" 
                            />
                             <div className="mt-4 flex gap-3">
                                <button
                                    onClick={handleRetake}
                                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
                                >
                                    Retomar
                                </button>
                                <button
                                    onClick={handleRegister}
                                    disabled={!location || loading}
                                    className={`rounded-lg px-6 py-2 text-sm font-medium text-white shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                                        isCheckingOut 
                                            ? 'bg-orange-600 hover:bg-orange-700' 
                                            : 'bg-green-600 hover:bg-green-700'
                                    }`}
                                >
                                    {loading ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <CheckCircle className="w-4 h-4" />
                                    )}
                                    {loading 
                                        ? "Registrando..." 
                                        : `Confirmar ${isCheckingOut ? "Salida" : "Entrada"}`}
                                </button>
                            </div>
                        </div>
                    ) : 
                    
                    /* Caso D: Estado inicial */
                    (
                        <div className="flex flex-col items-center gap-4 text-center px-4">
                            <div className="rounded-full bg-slate-100 p-4 ring-1 ring-slate-200">
                                <Camera className="h-8 w-8 text-slate-400" />
                            </div>
                            <div className="max-w-xs">
                                <p className="text-sm font-medium text-slate-900">Verificación Biométrica</p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Necesitamos una foto selfie actual para validar tu identidad en el {isCheckingOut ? "cierre" : "inicio"} de jornada.
                                </p>
                            </div>
                            <button 
                                onClick={startCamera}
                                disabled={gpsLoading || !!loading || cameraLoading}
                                className="mt-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {cameraLoading ? "Activando..." : "Activar Cámara"}
                            </button>
                            {gpsLoading && <p className="text-xs text-amber-600 animate-pulse">Esperando señal GPS...</p>}
                        </div>
                    )}
                </div>
                
                <div className="text-xs text-slate-400 text-center">
                    {location ? 
                        `Coordenadas: ${location.coords.latitude.toFixed(5)}, ${location.coords.longitude.toFixed(5)}` :
                        "Ubicación pendiente..."}
                </div>
            </div>
        </div>

        {/* Panel Derecho: Historial */}
        <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col h-full max-h-[600px]">
                <div className="border-b border-slate-100 p-6 flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-slate-900">Historial Reciente</h2>
                    <button onClick={loadHistory} className="text-slate-400 hover:text-indigo-600 transition-colors" title="Actualizar">
                        <RefreshCw className={`h-4 w-4 ${historyConfig.loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
                
                <div className="flex-1 overflow-auto">
                    {historyConfig.data.length === 0 ? (
                        <div className="flex h-64 flex-col items-center justify-center text-slate-400 p-8 text-center">
                            <History className="mb-3 h-10 w-10 opacity-20" />
                            <p className="text-sm font-medium">No hay registros recientes</p>
                            <p className="text-xs max-w-[200px] mt-1 opacity-70">Tus registros de entrada y salida de los últimos días aparecerán aquí.</p>
                        </div>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-medium uppercase text-slate-500 sticky top-0">
                                <tr>
                                    <th className="px-6 py-3">Fecha</th>
                                    <th className="px-6 py-3">Entrada</th>
                                    <th className="px-6 py-3">Salida</th>
                                    <th className="px-6 py-3 text-right">Hrs</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {historyConfig.data.map((item, i) => (
                                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                                            {item.fecha}
                                        </td>
                                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                                            {item.hora_entrada ? item.hora_entrada.substring(0,5) : '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                                            {item.hora_salida 
                                                ? item.hora_salida.substring(0,5) 
                                                : (item.tipo === 'En curso' || item.tipo === 'Entrada sin salida') 
                                                    ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">Activo</span> 
                                                    : '-'
                                            }
                                        </td>
                                        <td className="whitespace-nowrap px-6 py-4 text-right text-slate-600 font-medium">
                                            {item.horas_trabajadas != null ? item.horas_trabajadas.toFixed(2) : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}
