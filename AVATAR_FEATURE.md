# 📸 Funcionalidad de Foto de Perfil

## ✅ Implementación Completa

### Backend (Django)

#### 1. **Modelo User** (`apps/users/models.py`)
```python
avatar = models.ImageField(
    upload_to='avatars/',
    blank=True,
    null=True,
    db_column="avatar",
)
```

#### 2. **Serializer** (`apps/users/serializers.py`)
```python
class UserSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(required=False, allow_null=True)
    # ... resto de campos
```

#### 3. **Endpoints** (`apps/users/views.py`)

**Subir/Actualizar Avatar:**
```
POST /api/users/users/upload_avatar/
Content-Type: multipart/form-data
Body: { avatar: File }
```

**Eliminar Avatar:**
```
DELETE /api/users/users/delete_avatar/
```

**Obtener Usuario Actual (incluye avatar):**
```
GET /api/users/users/me/
```

#### 4. **Configuración Media** (`talenttrack_api/settings.py`)
```python
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
```

#### 5. **URLs para servir media** (`talenttrack_api/urls.py`)
```python
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
```

### Frontend (React + TypeScript)

#### 1. **Servicio API** (`services/serviciosAPI.ts`)

```typescript
servicioUsuarios = {
  // Subir avatar
  subirAvatar: async (archivo: File): Promise<User> => {
    const formData = new FormData();
    formData.append('avatar', archivo);
    return await apiClient.post('/api/users/users/upload_avatar/', formData);
  },

  // Eliminar avatar
  eliminarAvatar: async (): Promise<void> => {
    await apiClient.delete('/api/users/users/delete_avatar/');
  },

  // Actualizar perfil
  actualizarPerfil: async (datos: Partial<User>): Promise<User> => {
    return await apiClient.patch('/api/users/users/update_profile/', datos);
  },
}
```

#### 2. **Página de Ajustes** (`pages/AjustesPage.tsx`)

**Características implementadas:**
- ✅ Vista previa de avatar antes de subir
- ✅ Validación de tipo de archivo (solo imágenes)
- ✅ Validación de tamaño (máximo 5MB)
- ✅ Botón para subir/cambiar foto
- ✅ Botón para eliminar foto
- ✅ Estados de carga con spinner
- ✅ Diseño responsive (mobile y desktop)
- ✅ Hover overlay para cambiar foto
- ✅ Mensaje de confirmación antes de eliminar

**Componentes clave:**
```tsx
// Input oculto para selección de archivo
<input
  ref={inputArchivoRef}
  type="file"
  accept="image/*"
  onChange={handleSeleccionarAvatar}
  className="hidden"
/>

// Avatar con overlay hover
<div className="relative group">
  {avatar && <img src={avatar} />}
  <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100">
    <button onClick={() => inputArchivoRef.current?.click()}>
      <Camera size={24} />
    </button>
  </div>
</div>
```

#### 3. **AuthContext actualizado** (`context/AuthContext.tsx`)

```typescript
actualizarUsuario: (nuevoUsuario?: UsuarioAutenticado) => Promise<void>
```
Ahora acepta un usuario como parámetro para actualizar directamente sin hacer fetch adicional.

#### 4. **Header actualizado** (`components/layout/Header.tsx`)

Muestra el avatar del usuario en el header:
```tsx
{usuario.avatar ? (
  <img src={usuario.avatar.startsWith('http') ? usuario.avatar : `http://127.0.0.1:8000${usuario.avatar}`} />
) : (
  <div className="rounded-full bg-brand-600">
    {usuario.username?.charAt(0).toUpperCase()}
  </div>
)}
```

## 🚀 Uso

### Para todos los roles:

1. **Acceder a Ajustes:**
   - Click en avatar/perfil en el header
   - Seleccionar "Mi Perfil" o "Ajustes"

2. **Subir foto:**
   - Click en el botón "Subir foto" o en el ícono de cámara
   - Seleccionar imagen (JPG, PNG, GIF, máx 5MB)
   - La foto se sube automáticamente
   - Vista previa inmediata

3. **Cambiar foto:**
   - Hover sobre el avatar actual
   - Click en el ícono de cámara
   - Seleccionar nueva imagen

4. **Eliminar foto:**
   - Click en botón "Eliminar"
   - Confirmar acción
   - Vuelve al avatar con iniciales

## 📁 Estructura de Archivos

```
backend/
├── media/
│   └── avatars/          # Fotos de perfil subidas
│       ├── user1_abc123.jpg
│       └── user2_def456.png
├── apps/users/
│   ├── models.py         # Campo avatar agregado
│   ├── serializers.py    # Avatar en serializer
│   └── views.py          # Endpoints upload/delete

frontend/
└── src/
    ├── pages/
    │   └── AjustesPage.tsx    # Página con upload UI
    ├── services/
    │   └── serviciosAPI.ts    # Servicios de avatar
    ├── context/
    │   └── AuthContext.tsx    # actualizedUsuario
    └── components/layout/
        └── Header.tsx         # Muestra avatar
```

## 🔒 Seguridad

- ✅ Autenticación requerida (JWT)
- ✅ Solo el usuario puede subir/eliminar su propio avatar
- ✅ Validación de tipo MIME en frontend
- ✅ Validación de tamaño en frontend (5MB)
- ✅ Django ImageField valida en backend
- ✅ Archivos almacenados en carpeta media aislada

## 🎨 Validaciones Implementadas

### Frontend:
```typescript
// Tipo de archivo
if (!archivo.type.startsWith('image/')) {
  alert('Por favor selecciona un archivo de imagen válido');
  return;
}

// Tamaño
if (archivo.size > 5 * 1024 * 1024) {
  alert('La imagen debe ser menor a 5MB');
  return;
}
```

### Backend:
- Django `ImageField` valida automáticamente
- Pillow procesa y valida imágenes
- `upload_to='avatars/'` organiza archivos

## 🎯 Características Responsive

- **Mobile (<640px):**
  - Avatar centrado
  - Botones en columna
  - Tamaño 96px (w-24 h-24)

- **Desktop (≥640px):**
  - Avatar a la izquierda
  - Info a la derecha
  - Botones en fila
  - Tamaño 112px (w-28 h-28)

## 🔧 Migración de Base de Datos

```bash
cd backend
python manage.py makemigrations users --name add_avatar_field
python manage.py migrate
```

**Migración creada:** `0002_add_avatar_field.py`

## 📝 Notas Técnicas

1. **URL de Avatar:**
   - Backend: `/media/avatars/filename.jpg`
   - Frontend construye: `http://127.0.0.1:8000/media/avatars/filename.jpg`

2. **Eliminación de Avatar Anterior:**
   - Al subir nueva foto, se elimina la anterior automáticamente
   - Evita acumulación de archivos huérfanos

3. **Estados de Carga:**
   - Spinner durante upload
   - Botones deshabilitados mientras carga
   - Feedback visual inmediato

4. **Manejo de Errores:**
   - Try-catch en todas las operaciones
   - Alertas informativas al usuario
   - Console.error para debugging

## ✨ Disponible para Todos los Roles

- ✅ SuperAdmin
- ✅ Admin RRHH
- ✅ Manager
- ✅ Empleado
- ✅ Auditor

Todos los roles pueden acceder a la página de Ajustes y subir su foto de perfil desde el mismo lugar.
