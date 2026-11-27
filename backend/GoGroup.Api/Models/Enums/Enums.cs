namespace GoGroup.Api.Models.Enums;

// Los enums se guardan como texto (VARCHAR) con una restricción CHECK que limita los valores,
// tal como indica el diccionario de datos. Ver Data/Configurations.

/// <summary>Usuarios.ProveedorAuth: origen de la cuenta.</summary>
public enum ProveedorAuth { Local, Google }

/// <summary>Usuarios.Rol: rol global.</summary>
public enum RolGlobal { Usuario, Admin }

/// <summary>Viajes.Tipo: modo del viaje.</summary>
public enum TipoViaje { Individual, Grupal }

/// <summary>MiembrosViaje.RolEnViaje: rol dentro de un viaje.</summary>
public enum RolEnViaje { Organizador, Participante }

/// <summary>Gastos.Categoria.</summary>
public enum CategoriaGasto { Transporte, Hospedaje, Comida, Actividades, Otros }

/// <summary>Aportaciones.Estado.</summary>
public enum EstadoAportacion { Pendiente, Confirmada }
