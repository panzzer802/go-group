namespace GoGroup.Api.DTOs.Responses;

/// <summary>Lugar encontrado por nombre (RF-18). Nombre corto para el campo "Lugar" y dirección completa.</summary>
public sealed record LugarResponse(string Nombre, string Direccion, decimal Latitud, decimal Longitud);
