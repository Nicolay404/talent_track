# Plan de Pruebas: Módulo de Definición de KPIs
**Rol:** Superadmin | **Metodología:** Modelo en V

---

## 1. Contexto
Este documento detalla los casos de prueba seleccionados para validar el flujo crítico de "Creación de Definiciones de KPI". Se cubre desde la lógica unitaria hasta la experiencia de usuario final.

---

## 2. Matriz de Pruebas

### A. Prueba Unitaria (Fase de Validación: Código)
*Validación de reglas de negocio en el modelo `DefinicionKPI`.*

| ID | Módulo | Descripción | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|
| **PU-KPI-001** | `models/kpi.py` | Validar que no se permitan metas negativas. | `meta_por_defecto=-50` | `ValidationError`: La meta debe ser >= 0. |

### B. Prueba de Integración (Fase de Validación: API)
*Validación de la comunicación entre API y Base de Datos.*

| ID | Componente | Descripción | Endpoint | Resultado Esperado |
|---|---|---|---|---|
| **PI-KPI-001** | `DefinicionKPIViewSet` | Verificar persistencia de datos vía API. | `POST /api/hr/definiciones-kpi/` <br> `{ "nombre": "Rotación", "meta": 5 }` | Status **201 Created** y registro en BD. |

### C. Prueba de Sistema (Fase de Validación: End-to-End)
*Validación del flujo completo en la interfaz de usuario.*

| ID | Requisito | Pasos | Resultado Esperado | Estado |
|---|---|---|---|---|
| **PS-KPI-001** | RF-13 (Gestión KPIs) | 1. Login como Superadmin.<br>2. Ir a RRHH > KPIs.<br>3. Click "+ Nueva Definición".<br>4. Llenar form y Guardar. | El modal se cierra, sale notificación de éxito y el KPI aparece en la lista sin recargar. | ⬜ Pendiente |

---

## 3. Registro de Ejecución
*Espacio reservado para pegar evidencias (capturas de pantalla o logs) cuando se ejecuten las pruebas.*

- [ ] Pruebas Unitarias Ejecutadas
- [ ] Pruebas de Integración Ejecutadas
- [ ] Pruebas de Sistema Ejecutadas
