import { BedDouble, Car, Package, Ticket, Utensils, type LucideIcon } from '../ui/iconos';
import type { CategoriaGasto } from '../../types/dtos';

/** Ícono de línea de cada categoría de gasto (Gastos.Categoria). */
export const iconoCategoria: Record<CategoriaGasto, LucideIcon> = {
  Transporte: Car,
  Hospedaje: BedDouble,
  Comida: Utensils,
  Actividades: Ticket,
  Otros: Package,
};
