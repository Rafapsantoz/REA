import { ChecklistAbertura, TipoGarantiaPermitida } from '../types';

export const TIPOS_GARANTIA_OPCOES: ReadonlyArray<{ id: TipoGarantiaPermitida; label: string }> = [
  { id: 'caucao', label: 'Caução' },
  { id: 'capitalizacao', label: 'Capitalização' },
  { id: 'seguro_fianca', label: 'Seguro Fiança' },
  { id: 'fiador', label: 'Fiador Tradicional' },
  { id: 'manoel_jeronimo', label: 'Manoel Jerônimo' }
];

export function obterTiposGarantiaAtivos(checklist: ChecklistAbertura): TipoGarantiaPermitida[] {
  if (checklist.tiposGarantidor && checklist.tiposGarantidor.length > 0) {
    return checklist.tiposGarantidor;
  }
  return checklist.tipoGarantidor ? [checklist.tipoGarantidor] : [];
}

function normalizarTextoSimples(valor: string): string {
  return (valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function garantidorEhManoelJeronimo(checklist: ChecklistAbertura): boolean {
  const tiposAtivos = obterTiposGarantiaAtivos(checklist);
  if (tiposAtivos.includes('manoel_jeronimo')) return true;

  return tiposAtivos.some((tipo) => {
    const quem = normalizarTextoSimples(checklist.garantidoresDetalhes?.[tipo]?.quem || '');
    return quem.includes('manoel jeronimo') || quem.includes('imobiliaria manoel');
  });
}

export function exigeNotaPromissoria(checklist: ChecklistAbertura): boolean {
  const tiposAtivos = obterTiposGarantiaAtivos(checklist);
  return tiposAtivos.includes('fiador') || garantidorEhManoelJeronimo(checklist);
}
