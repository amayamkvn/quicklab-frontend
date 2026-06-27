# ToastService

Servicio reutilizable para mostrar notificaciones toast usando PrimeNG en toda la aplicación.

## Instalación

El servicio ya está configurado globalmente en `app.config.ts` y el componente `<p-toast>` está disponible en `app.component.html`.

## Uso

### Importar el servicio

```typescript
import { ToastService } from '../../../shared/services/toast.service';

constructor(private toastService: ToastService) {}
```

### Métodos disponibles

#### 1. Success (Éxito)
```typescript
// Uso básico
this.toastService.success('Operación completada exitosamente');

// Con título personalizado
this.toastService.success('Paciente creado correctamente', 'Éxito');

// Con opciones adicionales
this.toastService.success('Datos guardados', 'Éxito', {
    life: 5000,        // Duración en ms (default: 3000)
    closable: true,     // Mostrar botón de cerrar (default: true)
    sticky: false      // Permanecer visible hasta cerrar (default: false)
});
```

#### 2. Error
```typescript
// Uso básico
this.toastService.error('No se pudo completar la operación');

// Con título personalizado
this.toastService.error('Error al guardar los datos', 'Error del servidor');

// Con opciones
this.toastService.error('Error crítico', 'Atención', {
    sticky: true,      // Permanecer visible hasta cerrar manualmente
    life: 10000
});
```

#### 3. Warning (Advertencia)
```typescript
// Uso básico
this.toastService.warn('Por favor complete todos los campos');

// Con título personalizado
this.toastService.warn('Datos incompletos', 'Advertencia');
```

#### 4. Info (Información)
```typescript
// Uso básico
this.toastService.info('Procesando solicitud...');

// Con título personalizado
this.toastService.info('Sincronización en progreso', 'Información');
```

### Limpiar todos los toasts

```typescript
this.toastService.clear();
```

## Ejemplos de uso en diferentes escenarios

### En operaciones HTTP exitosas

```typescript
this.patientsService.create(patientData).subscribe({
    next: (response) => {
        this.toastService.success('Paciente creado correctamente');
        this.router.navigate(['/app/patients']);
    },
    error: (error) => {
        this.toastService.error('No se pudo crear el paciente');
    }
});
```

### En validaciones de formularios

```typescript
if (this.form.invalid) {
    this.toastService.warn('Por favor complete todos los campos requeridos', 'Formulario incompleto');
    return;
}
```

### Con mensajes dinámicos

```typescript
const userName = 'Juan Pérez';
this.toastService.success(`Bienvenido, ${userName}!`);
```

## Opciones disponibles

| Opción | Tipo | Default | Descripción |
|--------|------|---------|-------------|
| `summary` | string | - | Título del toast (sobrescribe el default) |
| `detail` | string | - | Mensaje detallado (sobrescribe el mensaje principal) |
| `life` | number | 3000 | Duración en milisegundos |
| `closable` | boolean | true | Mostrar botón de cerrar |
| `sticky` | boolean | false | Permanecer visible hasta cerrar manualmente |

## Notas

- El servicio está disponible globalmente, no necesitas agregarlo a los providers de cada componente
- Los toasts se muestran en la esquina superior derecha por defecto (configuración de PrimeNG)
- Puedes usar el servicio en cualquier componente inyectándolo en el constructor

