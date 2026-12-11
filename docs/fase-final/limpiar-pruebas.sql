/*
  GO-GROUP · Limpieza de los datos que dejan los scripts de verificación.

  Los scripts docs/semana2, docs/semana3 y docs/fase-final/verificar-*.py registran usuarios con
  correo @prueba.mx y eliminan sus viajes al terminar, pero los usuarios se quedan. Este script los
  borra junto con todo lo que todavía dependa de ellos. NO toca a los usuarios de la demo
  (@gogroup.mx) ni a ninguna otra cuenta.

  Ejecútalo SOLO en tu base de desarrollo, antes de la exposición:
    sqlcmd -S localhost\SQLEXPRESS -d GoGroup -E -f 65001 -i docs\fase-final\limpiar-pruebas.sql
*/
-- El índice único filtrado de Viajes.CodigoInvitacion exige estas opciones (sqlcmd las trae apagadas).
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRANSACTION;

DECLARE @Usuarios TABLE (Id INT PRIMARY KEY);
INSERT INTO @Usuarios (Id) SELECT Id FROM Usuarios WHERE Correo LIKE '%@prueba.mx';

-- Viajes creados por esos usuarios (la BD borra en cascada todo lo que depende del viaje).
-- Antes se borran las tablas con llaves NO ACTION / ClientCascade hacia Viajes.
DECLARE @Viajes TABLE (Id INT PRIMARY KEY);
INSERT INTO @Viajes (Id) SELECT Id FROM Viajes WHERE CreadoPorId IN (SELECT Id FROM @Usuarios);

DELETE FROM Votos WHERE VotacionId IN (SELECT Id FROM Votaciones WHERE ViajeId IN (SELECT Id FROM @Viajes));
DELETE FROM Notas WHERE ViajeId IN (SELECT Id FROM @Viajes);
DELETE FROM Viajes WHERE Id IN (SELECT Id FROM @Viajes);

-- Lo que esos usuarios dejaron en viajes ajenos.
DELETE FROM ArticulosEquipaje WHERE CreadoPorId IN (SELECT Id FROM @Usuarios);
UPDATE ArticulosEquipaje SET AsignadoAId = NULL WHERE AsignadoAId IN (SELECT Id FROM @Usuarios);
DELETE FROM Votos WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM ConfirmacionesPase WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM Notas WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM GastoParticipantes WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM Gastos WHERE PagadoPorId IN (SELECT Id FROM @Usuarios);
DELETE FROM Liquidaciones WHERE DeUsuarioId IN (SELECT Id FROM @Usuarios) OR AUsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM Aportaciones WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM MiembrosViaje WHERE UsuarioId IN (SELECT Id FROM @Usuarios);

DELETE FROM UsosIA WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM TokensPush WHERE UsuarioId IN (SELECT Id FROM @Usuarios);
DELETE FROM Usuarios WHERE Id IN (SELECT Id FROM @Usuarios);

SELECT (SELECT COUNT(*) FROM @Usuarios) AS UsuariosBorrados, (SELECT COUNT(*) FROM @Viajes) AS ViajesBorrados;
COMMIT TRANSACTION;
