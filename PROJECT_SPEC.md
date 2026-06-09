# Driver Recruitment CRM

## Objetivo

Crear un CRM/ATS de reclutamiento para motoristas de delivery.

El sistema debe permitir que candidatos se registren, suban documentos y consulten su estado; que supervisores de flota gestionen candidatos de su propia flota; y que administradores generales controlen ciudades, flotas, usuarios, candidatos, documentos, solicitudes internas y aprobaciones.

## Portales

1. Portal del candidato
2. Portal del supervisor de flota
3. Portal del administrador general

## Roles

- CANDIDATE
- FLEET_SUPERVISOR
- ADMIN

## Módulos principales

- Autenticación
- Roles y permisos
- Ciudades
- Flotas
- Supervisores
- Candidatos
- Documentos
- Estados del proceso
- Solicitudes internas
- Historial de cambios
- Auditoría
- Dashboard
- Reportes básicos

## Estados del candidato

- nuevo
- perfil_incompleto
- documentos_enviados
- en_revision
- observado
- aprobado
- rechazado
- bloqueado
- activado

## Estados de documentos

- pending
- approved
- rejected

## Estados de solicitudes internas

- pending
- in_review
- approved
- rejected
- cancelled

## Reglas de negocio

- Un candidato pertenece a una ciudad y a una flota.
- Una flota puede operar en mÃºltiples ciudades.
- Un supervisor solo puede ver candidatos de su flota.
- El admin puede ver y modificar todo.
- El candidato solo puede ver y editar su propio perfil mientras no esté aprobado.
- Validar duplicados por DNI, teléfono, licencia y placa.
- El cambio de flota solo puede solicitarse si el candidato tiene al menos 30 días sin trabajar con la flota anterior.
- Toda acción importante debe quedar registrada en historial.
- Todo cambio sensible debe quedar registrado en audit_logs.
