# Codex Instructions

## Reglas generales

Antes de escribir código, revisar:

- PROJECT_SPEC.md
- UI_DESIGN_SYSTEM.md
- DATABASE_SCHEMA.md
- USER_ROLES.md
- DEVELOPMENT_PHASES.md

## Reglas de desarrollo

- No construir todo el sistema en una sola tarea.
- Trabajar por fases.
- Antes de modificar archivos, explicar brevemente el plan.
- Después de modificar archivos, explicar qué cambió y cómo probarlo.
- No romper funcionalidades existentes.
- Mantener TypeScript estricto.
- Mantener componentes reutilizables.
- Evitar estilos inline.
- Evitar duplicación de componentes.
- Usar Shadcn/UI como base.
- Usar Tailwind para estilos.
- Usar Lucide para iconos.
- Usar Framer Motion solo para animaciones sutiles.
- Mantener diseño Mobile First.
- Todas las rutas protegidas deben validar rol.
- Toda acción sensible debe registrarse en audit_logs.

## Reglas UI

- No usar Bootstrap.
- No usar AdminLTE.
- No usar plantillas genéricas.
- No usar sombras pesadas.
- No usar degradados excesivos.
- Mantener estética tipo Linear, Stripe y Vercel.
- Modo oscuro por defecto.
- Cada pantalla debe usar componentes del Design System.

## Definición de terminado

Una tarea está terminada cuando:

- El código compila.
- No hay errores TypeScript.
- La pantalla es responsive.
- La funcionalidad se puede probar manualmente.
- Se documentaron archivos modificados.
- Se explicó cómo probar.