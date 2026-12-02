import { Texto } from '../../components/ui';

/** Logotipo de texto: "GO-GROUP" con el guion en el color de acento. */
export function Logo({ grande = false }: { grande?: boolean }) {
  const estilo = grande ? { fontSize: 36, lineHeight: 42, letterSpacing: -0.8 } : { fontSize: 18, lineHeight: 24, letterSpacing: -0.2 };
  return (
    <Texto peso="semibold" style={estilo} accessibilityRole="header" accessibilityLabel="GO-GROUP">
      GO<Texto peso="semibold" className="text-acento" style={estilo}>-</Texto>GROUP
    </Texto>
  );
}
