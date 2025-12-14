# 📱 Guía de Diseño Responsive - TalentTrack

## ✅ Mejoras Implementadas

### 🎨 Componentes Base Optimizados

#### 1. **Sidebar** (`components/layout/Sidebar.tsx`)
- ✅ Logo dinámico: muestra logo completo en desktop, logo pequeño en mobile
- ✅ Navegación con scroll suave y scrollbar personalizado
- ✅ Botones con `active:scale-95` para feedback táctil
- ✅ Padding adaptativo: `p-3 md:p-4`
- ✅ Textos con `truncate` para evitar overflow

**Logos utilizados:**
- Desktop: `/src/assets/talenTrackLogo_SVG.svg` (logo completo)
- Mobile: `/src/assets/talentrack_small.svg` (logo pequeño)

#### 2. **Header** (`components/layout/Header.tsx`)
- ✅ Altura adaptativa: `h-14 sm:h-16`
- ✅ Búsqueda: input completo en desktop, solo ícono en mobile
- ✅ Spacing responsivo: `gap-1.5 sm:gap-2 md:gap-3`
- ✅ Avatar de usuario: `w-8 sm:w-9 md:w-10`
- ✅ Info de usuario visible solo en `lg:` (1024px+)

#### 3. **Card** (`components/ui/Card.tsx`)
- ✅ Padding adaptativo: `p-4 sm:p-6`
- ✅ Bordes redondeados: `rounded-lg sm:rounded-xl`
- ✅ Títulos con `truncate` y tamaños responsive
- ✅ Hover shadow mejorado

#### 4. **Button** (`components/ui/Button.tsx`)
- ✅ Tamaños responsive:
  - `sm`: `h-8 px-2.5 sm:px-3 text-xs`
  - `md`: `h-9 sm:h-10 px-3 sm:px-4 text-xs sm:text-sm`
  - `lg`: `h-10 sm:h-12 px-4 sm:px-6 text-sm sm:text-base`
- ✅ Efecto `active:scale-95` para feedback táctil
- ✅ Transiciones suaves con `duration-200`

#### 5. **Input** (`components/ui/Input.tsx`)
- ✅ Padding adaptativo: `px-3 sm:px-3.5 py-2 sm:py-2.5`
- ✅ Texto: `text-sm sm:text-base`
- ✅ Labels: `text-xs sm:text-sm`
- ✅ Mensajes de error con emoji `⚠️`

#### 6. **GlassCard** (`components/layout/GlassCard.tsx`)
- ✅ Padding: `p-4 sm:p-6 md:p-8`
- ✅ Bordes: `rounded-xl sm:rounded-2xl`
- ✅ Sombras: `shadow-lg sm:shadow-xl`

#### 7. **DashboardShell** (`components/layout/DashboardShell.tsx`)
- ✅ Contenedor: `p-3 sm:p-4 md:p-6 lg:p-8`
- ✅ Scrollbar personalizado delgado
- ✅ Max-width: `max-w-7xl mx-auto`

### 🆕 Nuevo Componente

#### **ResponsiveTable** (`components/ui/ResponsiveTable.tsx`)
Componente genérico para tablas responsive:
- ✅ Desktop: tabla tradicional con scroll horizontal
- ✅ Mobile: cards apilados con layout vertical
- ✅ Columnas con opción `mobileHidden` para ocultar en mobile
- ✅ Loading states y mensajes de empty state
- ✅ Soporte para `onRowClick`

**Uso:**
```tsx
<ResponsiveTable
  data={empleados}
  columns={[
    { key: 'nombre', header: 'Nombre' },
    { key: 'email', header: 'Email', mobileHidden: true },
    { key: 'departamento', header: 'Depto' },
  ]}
  keyExtractor={(emp) => emp.id}
  onRowClick={(emp) => verDetalle(emp)}
/>
```

### 📄 Páginas Optimizadas

#### **LoginPage** (`pages/LoginPage.tsx`)
- ✅ Logo SVG completo centrado
- ✅ Card con padding responsive
- ✅ Formulario con spacing adaptativo
- ✅ Botón grande (`size="lg"`) con spinner
- ✅ Mensajes de error con diseño mejorado

#### **DashboardRRHH** (`pages/rrhh/DashboardPage.tsx`)
- ✅ Títulos: `text-xl sm:text-2xl lg:text-3xl`
- ✅ Grid de estadísticas: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`
- ✅ Gap adaptativo: `gap-4 sm:gap-6`
- ✅ Cards de cumpleaños y alertas optimizados
- ✅ Íconos con tamaños responsive

### 🎨 Estilos Globales

#### **index.css**
Agregadas utilidades personalizadas:

1. **Scrollbar delgado:**
   ```css
   .scrollbar-thin /* ancho: 6px */
   .scrollbar-thumb-slate-300 /* thumb claro */
   .scrollbar-thumb-slate-700 /* thumb oscuro */
   .scrollbar-track-transparent /* track transparente */
   ```

2. **Animación fade-in:**
   ```css
   .animate-fade-in /* 0.3s ease-in-out */
   ```

3. **Touch optimization:**
   ```css
   .touch-manipulation /* mejor respuesta táctil */
   ```

## 📐 Breakpoints de Tailwind

El proyecto usa estos breakpoints estándar:

| Breakpoint | Tamaño | Dispositivo |
|------------|--------|-------------|
| `sm:` | 640px | Móvil horizontal |
| `md:` | 768px | Tablet |
| `lg:` | 1024px | Desktop pequeño |
| `xl:` | 1280px | Desktop grande |
| `2xl:` | 1536px | Desktop muy grande |

## 🎯 Patrones de Uso

### 1. **Spacing Responsive**
```tsx
<div className="p-3 sm:p-4 md:p-6 lg:p-8">
<div className="gap-4 sm:gap-6">
<div className="space-y-4 sm:space-y-6">
```

### 2. **Texto Responsive**
```tsx
<h1 className="text-xl sm:text-2xl lg:text-3xl">
<p className="text-sm sm:text-base">
<span className="text-xs sm:text-sm">
```

### 3. **Grids Responsive**
```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
```

### 4. **Flex Responsive**
```tsx
<div className="flex flex-col sm:flex-row gap-4">
```

### 5. **Ocultar/Mostrar Elementos**
```tsx
<div className="hidden md:block"> {/* Solo desktop */}
<div className="md:hidden"> {/* Solo mobile */}
<div className="hidden lg:flex"> {/* Desktop grande y flex */}
```

### 6. **Tamaños de Iconos**
```tsx
<Icon size={16} className="sm:w-5 sm:h-5" />
<Icon size={18} className="sm:w-6 sm:h-6" />
```

## 🚀 Próximos Pasos Recomendados

Para continuar mejorando el responsive en otras páginas:

1. **Páginas de Documentos**: Aplicar `ResponsiveTable` para listas
2. **Formularios**: Usar `flex-col md:flex-row` en grupos de campos
3. **Modales**: Agregar `max-w-full md:max-w-lg` para ancho adaptativo
4. **Gráficos**: Configurar height responsive (`h-48 sm:h-64 lg:h-80`)

## 📱 Testing en Diferentes Dispositivos

El diseño está optimizado para:
- ✅ **Mobile**: 320px - 639px (iPhone SE, Galaxy S)
- ✅ **Tablet**: 640px - 1023px (iPad, Galaxy Tab)
- ✅ **Desktop**: 1024px+ (Laptops, Monitores)

## 🎨 Principios de Diseño Mobile-First

1. **Diseño base para móvil** → agregar clases `sm:` `md:` `lg:` para pantallas más grandes
2. **Touch-friendly**: mínimo 44px de altura para botones táctiles
3. **Scrollbar delgado**: no ocupar mucho espacio en mobile
4. **Feedback visual**: `active:scale-95` en botones interactivos
5. **Texto truncado**: usar `truncate` en textos largos
6. **Spacing flexible**: más apretado en mobile, más espacioso en desktop

---

**✨ Todos los componentes base están optimizados para responsive. Las páginas nuevas heredarán automáticamente estos estilos.**
