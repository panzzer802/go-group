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

/// <summary>UsosIA.Funcion: qué función con IA se usó (RF-23 y RF-24); cada una tiene su límite diario.</summary>
public enum FuncionIA { Itinerario, Asistente }

/// <summary>Intereses para la propuesta de itinerario con IA (RF-23).</summary>
public enum InteresViaje { Comida, Playa, Cultura, Aventura, VidaNocturna, Descanso }

/// <summary>Ritmo del itinerario propuesto con IA (RF-23).</summary>
public enum RitmoViaje { Tranquilo, Normal, Intenso }

/// <summary>PlantillasCatalogo.Clima: para ordenar las recomendaciones de Explorar.</summary>
public enum ClimaViaje { Calor, Templado, Frio }

/// <summary>PlantillasCatalogo.Categoria: tipo de destino.</summary>
public enum CategoriaDestino { Playa, Ciudad, Montana, PuebloMagico, Desierto }
