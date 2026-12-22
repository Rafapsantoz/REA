import React from 'react';
import { aplicarMascaraMoedaInput, formatarMoedaBR } from '../utils/masks';

interface MoedaInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value?: number | null;
  onChangeValue: (valor: number) => void;
  mostrarZero?: boolean;
}

export const MoedaInput: React.FC<MoedaInputProps> = ({
  value,
  onChangeValue,
  mostrarZero = false,
  placeholder = '0,00',
  className = '',
  ...rest
}) => {
  const temValor =
    value !== undefined &&
    value !== null &&
    !Number.isNaN(value) &&
    (mostrarZero || value > 0);

  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      placeholder={placeholder}
      value={temValor ? formatarMoedaBR(value) : ''}
      onChange={(e) => {
        const { numero } = aplicarMascaraMoedaInput(e.target.value);
        onChangeValue(numero);
      }}
      className={className}
    />
  );
};
