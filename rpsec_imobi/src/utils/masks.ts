/**
 * Utilitários de máscara automática e validação de campos brasileiros.
 */

export function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function maskCnpj(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

/**
 * RG varia conforme a UF emissora (ex.: SP 00.000.000-X, MG MG-00.000.000, RS 10 dígitos, DF 7 dígitos).
 * Mantém letras, números e separadores padrão sem impor máscara fixa de um único estado.
 */
export function maskRg(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^0-9A-Z.\-/\s]/g, '')
    .slice(0, 20);
}

export function maskTelefone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function maskCep(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function maskData(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function brToIsoDate(br?: string): string {
  if (!br) return '';
  const match = br.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const [, dia, mes, ano] = match;
  return `${ano}-${mes}-${dia}`;
}

export function isoToBrDate(iso?: string): string {
  if (!iso) return '';
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  const [, ano, mes, dia] = match;
  return `${dia}/${mes}/${ano}`;
}

export type StatusChecagemCampo = 'vazio' | 'valido' | 'invalido';

export function checarTelefone(value?: string): StatusChecagemCampo {
  if (!value || !value.trim()) return 'vazio';
  const digits = value.replace(/\D/g, '');
  return digits.length === 10 || digits.length === 11 ? 'valido' : 'invalido';
}

export function checarEmail(value?: string): StatusChecagemCampo {
  if (!value || !value.trim()) return 'vazio';
  const limpo = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpo) ? 'valido' : 'invalido';
}

export function formatarMoedaBR(valor?: number | null): string {
  if (valor === undefined || valor === null || Number.isNaN(valor)) return '';
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function aplicarMascaraMoedaInput(texto: string): { formatado: string; numero: number } {
  const digits = texto.replace(/\D/g, '');
  if (!digits) {
    return { formatado: '', numero: 0 };
  }
  const numero = Number(digits) / 100;
  return {
    formatado: formatarMoedaBR(numero),
    numero
  };
}
