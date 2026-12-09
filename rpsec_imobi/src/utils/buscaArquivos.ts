import { PastaDigital, StatusContrato } from '../types';

export const ROOT_FOLDER_ID = 'root_arquivo';

export function isContratoFechado(
  item: { status?: StatusContrato; statusContrato?: StatusContrato }
): boolean {
  return (item.status ?? item.statusContrato) === 'encerrado';
}

export function normalizarTextoBusca(valor: string): string {
  return (valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Realiza match flexível por texto: normaliza acentos/maiúsculas e verifica
 * se todos os termos digitados aparecem no texto alvo (em qualquer ordem).
 */
export function corresponderTextoArquivo(alvo: string, termo: string): boolean {
  const termoNorm = normalizarTextoBusca(termo);
  if (!termoNorm) return true;

  const alvoNorm = normalizarTextoBusca(alvo);
  if (alvoNorm.includes(termoNorm)) return true;

  const tokens = termoNorm.split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((tk) => alvoNorm.includes(tk));
}

export function descreverCaminhoPasta(
  pastaId: string | undefined,
  pastas: PastaDigital[],
  rootLabel: string
): string[] {
  const pastaIds = new Set(pastas.map((p) => p.id));
  const caminho: string[] = [];
  let cursor: string | undefined = pastaId && pastaIds.has(pastaId) ? pastaId : ROOT_FOLDER_ID;
  const visitados = new Set<string>();

  while (cursor && cursor !== ROOT_FOLDER_ID && !visitados.has(cursor)) {
    visitados.add(cursor);
    const pasta = pastas.find((p) => p.id === cursor);
    if (!pasta) break;
    caminho.unshift(pasta.nome);
    cursor = pasta.parentId || ROOT_FOLDER_ID;
  }

  return [rootLabel, ...caminho];
}
