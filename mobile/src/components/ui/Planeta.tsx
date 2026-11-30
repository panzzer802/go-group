import { Component, memo, type ComponentType, type ReactNode } from 'react';

import { PlanetaRespaldo } from './planeta/PlanetaRespaldo';
import type { PropsPlaneta } from './planeta/medidas';

/**
 * Skia se carga de forma "perezosa" y protegida: si el módulo nativo no existe en el dispositivo
 * o el shader no compila, el require falla aquí y se usa el respaldo estático en lugar de tronar.
 */
let PlanetaSkia: ComponentType<PropsPlaneta> | null = null;
try {
  PlanetaSkia = require('./planeta/PlanetaSkia').PlanetaSkia;
} catch (error) {
  if (__DEV__) console.warn('[Planeta] Skia no disponible, se usa el respaldo:', error);
}

/** Atrapa errores al dibujar (p. ej. fallo de la GPU) y muestra el respaldo. */
class LimiteDeError extends Component<{ respaldo: ReactNode; children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };
  static getDerivedStateFromError() {
    return { fallo: true };
  }
  componentDidCatch(error: unknown) {
    if (__DEV__) console.warn('[Planeta] error al dibujar, se usa el respaldo:', error);
  }
  render() {
    return this.state.fallo ? this.props.respaldo : this.props.children;
  }
}

export type { PropsPlaneta };

export const Planeta = memo(function Planeta(props: PropsPlaneta) {
  const respaldo = <PlanetaRespaldo tamano={props.tamano} />;
  if (!PlanetaSkia) return respaldo;
  return (
    <LimiteDeError respaldo={respaldo}>
      <PlanetaSkia {...props} />
    </LimiteDeError>
  );
});
