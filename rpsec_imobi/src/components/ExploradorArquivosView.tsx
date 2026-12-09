import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Eye,
  FileImage,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Search,
  X
} from 'lucide-react';
import { AnexoArquivo, ContratoLocacaoCompleto } from '../types';
import {
  corresponderTextoArquivo,
  descreverCaminhoPasta,
  isContratoFechado,
  ROOT_FOLDER_ID
} from '../utils/buscaArquivos';
import { SessaoPastaDigital } from './contrato/SessaoPastaDigital';

interface ExploradorArquivosViewProps {
  contratos: ContratoLocacaoCompleto[];
  onUpdateContrato: (contratoAtualizado: ContratoLocacaoCompleto) => void;
}

export function contratoPossuiPastaArquivo(c: ContratoLocacaoCompleto): boolean {
  return Boolean(
    c.checklistAbertura?.pastaArquivoCriada ||
      (c.anexos && c.anexos.length > 0) ||
      (c.pastasDigitais && c.pastasDigitais.length > 0)
  );
}

interface ResultadoArquivoMatch {
  contrato: ContratoLocacaoCompleto;
  anexo: AnexoArquivo;
  pastaAlvoId: string;
  caminhoTexto: string;
}

interface ResultadoPastaMatch {
  contrato: ContratoLocacaoCompleto;
  pastaId: string;
  nomePasta: string;
  caminhoTexto: string;
}

export const ExploradorArquivosView: React.FC<ExploradorArquivosViewProps> = ({
  contratos,
  onUpdateContrato
}) => {
  // 'raiz' exibe o diretório principal "Arquivo"; 'arquivo' lista as pastas Contrato #X; 'contrato' abre o contrato escolhido
  const [nivel, setNivel] = useState<'raiz' | 'arquivo' | 'contrato'>('raiz');
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [contratoIdAtivo, setContratoIdAtivo] = useState<string | null>(null);
  const [subpastaInicialContrato, setSubpastaInicialContrato] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [previewAnexo, setPreviewAnexo] = useState<AnexoArquivo | null>(null);

  const contratosComPasta = useMemo(() => {
    return contratos
      .filter(contratoPossuiPastaArquivo)
      .sort((a, b) => Number(a.numeroOrdem || 0) - Number(b.numeroOrdem || 0));
  }, [contratos]);

  const contratosSemPasta = contratos.length - contratosComPasta.length;
  const emBuscaGlobal = busca.trim().length > 0 && nivel !== 'contrato';

  // Busca inteligente por nome de arquivo (com match flexível de texto) + pastas/contratos
  const { arquivosMatch, pastasMatch } = useMemo(() => {
    if (!emBuscaGlobal) {
      return { arquivosMatch: [] as ResultadoArquivoMatch[], pastasMatch: [] as ResultadoPastaMatch[] };
    }

    const arqLista: ResultadoArquivoMatch[] = [];
    const pastaLista: ResultadoPastaMatch[] = [];

    for (const c of contratosComPasta) {
      const pastasContrato = c.pastasDigitais || [];
      const pastaIdsSet = new Set(pastasContrato.map((p) => p.id));
      const rootLabel = `Contrato #${c.numeroOrdem}`;
      const textoContrato = `${rootLabel} ${c.locatario?.nome || ''} ${c.locador?.nome || ''} ${c.imovelEndereco || ''}`;

      if (corresponderTextoArquivo(textoContrato, busca)) {
        pastaLista.push({
          contrato: c,
          pastaId: ROOT_FOLDER_ID,
          nomePasta: rootLabel,
          caminhoTexto: `Arquivo > ${rootLabel}`
        });
      }

      for (const p of pastasContrato) {
        if (corresponderTextoArquivo(p.nome, busca)) {
          const caminho = descreverCaminhoPasta(p.id, pastasContrato, rootLabel);
          pastaLista.push({
            contrato: c,
            pastaId: p.id,
            nomePasta: p.nome,
            caminhoTexto: `Arquivo > ${caminho.join(' > ')}`
          });
        }
      }

      for (const anx of c.anexos) {
        if (corresponderTextoArquivo(anx.nome, busca)) {
          const pastaAlvoId =
            anx.pastaId && pastaIdsSet.has(anx.pastaId) ? anx.pastaId : ROOT_FOLDER_ID;
          const caminho = descreverCaminhoPasta(pastaAlvoId, pastasContrato, rootLabel);
          arqLista.push({
            contrato: c,
            anexo: anx,
            pastaAlvoId,
            caminhoTexto: `Arquivo > ${caminho.join(' > ')}`
          });
        }
      }
    }

    return { arquivosMatch: arqLista, pastasMatch: pastaLista };
  }, [emBuscaGlobal, contratosComPasta, busca]);

  const contratoAtivo = useMemo(
    () => contratosComPasta.find((c) => c.id === contratoIdAtivo) || null,
    [contratosComPasta, contratoIdAtivo]
  );

  const abrirDiretorioArquivo = () => {
    setNivel('arquivo');
    setContratoIdAtivo(null);
    setSubpastaInicialContrato(null);
    setSelecionado(null);
  };

  const abrirPastaContrato = (id: string, subpastaId: string | null = null) => {
    setContratoIdAtivo(id);
    setSubpastaInicialContrato(subpastaId);
    setNivel('contrato');
    setSelecionado(id);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho + Barrinha de pesquisa global por nome de arquivo */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-[#E2DFD7] dark:border-[#252B37]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619] dark:text-white tracking-tight">
            Pasta Digital & Arquivos
          </h1>
          <p className="text-sm text-[#525866] dark:text-slate-400 mt-1">
            Dê <strong>duplo-clique</strong> em <strong>Arquivo</strong> e depois em qualquer pasta <strong>Contrato #</strong> para gerenciar documentos e subpastas.
          </p>
        </div>

        {nivel !== 'contrato' && (
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#525866] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar arquivo por nome, pasta ou contrato..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full text-xs sm:text-sm pl-9 pr-8 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none focus:border-[#B91C1C]"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                aria-label="Limpar pesquisa de arquivo"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Container Principal estilo Computador */}
      <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 sm:p-5 space-y-4">
        {nivel === 'contrato' && contratoAtivo ? (
          <SessaoPastaDigital
            contrato={contratoAtivo}
            onChangeContrato={onUpdateContrato}
            rootLabel={`Contrato #${contratoAtivo.numeroOrdem}`}
            initialFolderId={subpastaInicialContrato}
            breadcrumbPrefix={[
              {
                label: 'Computador',
                onClick: () => {
                  setNivel('raiz');
                  setContratoIdAtivo(null);
                  setSubpastaInicialContrato(null);
                  setSelecionado(null);
                }
              },
              {
                label: 'Arquivo',
                onClick: abrirDiretorioArquivo
              }
            ]}
            onVoltarAcimaDaRaiz={abrirDiretorioArquivo}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Árvore lateral esquerda */}
            <div className="md:col-span-4 bg-slate-50 dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-3 space-y-1 max-h-[480px] overflow-y-auto">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#525866] dark:text-slate-400 px-2 pb-1">
                Diretórios
              </div>

              <div
                onClick={abrirDiretorioArquivo}
                className={`flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-xs cursor-pointer transition-colors ${
                  nivel === 'arquivo'
                    ? 'bg-rose-50 text-[#B91C1C] dark:bg-rose-950/50 dark:text-red-300 font-bold'
                    : 'text-[#141619] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-semibold'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {nivel === 'arquivo' ? (
                    <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className="truncate">Arquivo</span>
                </div>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] tabular-nums">
                  {contratosComPasta.length}
                </span>
              </div>

              <div className="pl-4 space-y-0.5">
                {contratosComPasta.map((c) => {
                  const fechado = isContratoFechado(c);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => abrirPastaContrato(c.id)}
                      className="w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-xs text-left text-[#525866] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder
                          className={`w-3.5 h-3.5 shrink-0 ${
                            fechado
                              ? 'text-red-600 dark:text-red-400 fill-red-500/20'
                              : 'text-emerald-600 dark:text-emerald-400 fill-emerald-500/20'
                          }`}
                        />
                        <span className="truncate font-medium">Contrato #{c.numeroOrdem}</span>
                      </span>
                      <span className="text-[10px] tabular-nums text-slate-400">
                        {c.anexos.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Painel principal estilo Explorer */}
            <div className="md:col-span-8 bg-slate-50 dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-4 min-h-[340px]">
              {/* Barra de endereço */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DFD7] dark:border-[#252B37]">
                <div className="flex items-center gap-1 text-xs">
                  {nivel === 'arquivo' && !emBuscaGlobal && (
                    <button
                      type="button"
                      onClick={() => {
                        setNivel('raiz');
                        setSelecionado(null);
                      }}
                      className="mr-1 px-2 py-1 rounded-md bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#525866] dark:text-slate-300 hover:text-[#141619] dark:hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Voltar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setNivel('raiz');
                      setSelecionado(null);
                      setBusca('');
                    }}
                    className={`px-1.5 py-0.5 rounded flex items-center gap-1 cursor-pointer ${
                      nivel === 'raiz' && !emBuscaGlobal
                        ? 'font-bold text-[#141619] dark:text-white'
                        : 'text-[#525866] dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Computador</span>
                  </button>

                  {nivel === 'arquivo' && !emBuscaGlobal && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="px-1.5 py-0.5 font-bold text-[#141619] dark:text-white">
                        Arquivo
                      </span>
                    </>
                  )}

                  {emBuscaGlobal && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="px-1.5 py-0.5 font-bold text-[#141619] dark:text-white">
                        Resultados da pesquisa: "{busca}"
                      </span>
                    </>
                  )}
                </div>

                {/* Legenda de cores (Em aberto vs Fechado) */}
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#525866] dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Em aberto</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span>Fechado</span>
                  </span>
                </div>
              </div>

              {/* RESULTADOS DA BARRA DE PESQUISA DE ARQUIVOS/PASTAS */}
              {emBuscaGlobal ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#525866] dark:text-slate-400 font-semibold">
                    <span>
                      {arquivosMatch.length} arquivo(s) e {pastasMatch.length} pasta(s) encontrados
                    </span>
                    <button
                      type="button"
                      onClick={() => setBusca('')}
                      className="text-xs text-[#B91C1C] dark:text-red-400 hover:underline cursor-pointer"
                    >
                      Limpar filtro
                    </button>
                  </div>

                  {/* Arquivos encontrados */}
                  {arquivosMatch.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Documentos encontrados ({arquivosMatch.length})
                      </span>
                      {arquivosMatch.map(({ contrato, anexo, pastaAlvoId, caminhoTexto }) => {
                        const ehImagem = Boolean(anexo.tipoMime?.startsWith('image/'));
                        const fechado = isContratoFechado(contrato);
                        return (
                          <div
                            key={`${contrato.id}_${anexo.id}`}
                            className="p-3 bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl flex flex-wrap items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-[#B91C1C] dark:text-red-400 flex items-center justify-center shrink-0">
                                {ehImagem ? <FileImage className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-[#141619] dark:text-white truncate">
                                    {anexo.nome}
                                  </span>
                                  <span
                                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                      fechado
                                        ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
                                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                    }`}
                                  >
                                    {fechado ? 'Fechado' : 'Em aberto'}
                                  </span>
                                </div>
                                <span className="text-[11px] text-[#525866] dark:text-slate-400 truncate block">
                                  {caminhoTexto} • {anexo.tamanho}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => abrirPastaContrato(contrato.id, pastaAlvoId)}
                                className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-[#1C212B] hover:bg-[#B91C1C] hover:text-white text-[11px] font-semibold text-[#141619] dark:text-slate-200 transition-colors cursor-pointer"
                              >
                                Abrir pasta
                              </button>
                              {anexo.url && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewAnexo(anexo)}
                                    title="Visualizar arquivo"
                                    aria-label={`Visualizar ${anexo.nome}`}
                                    className="p-1.5 rounded-md border border-[#E2DFD7] dark:border-[#252B37] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <a
                                    href={anexo.url}
                                    download={anexo.nome}
                                    title="Baixar arquivo"
                                    aria-label={`Baixar ${anexo.nome}`}
                                    className="p-1.5 rounded-md border border-[#E2DFD7] dark:border-[#252B37] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </a>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Pastas / Contratos encontrados */}
                  {pastasMatch.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Pastas encontradas ({pastasMatch.length})
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {pastasMatch.map((item) => {
                          const fechado = isContratoFechado(item.contrato);
                          return (
                            <button
                              key={`${item.contrato.id}_${item.pastaId}`}
                              type="button"
                              onClick={() => abrirPastaContrato(item.contrato.id, item.pastaId)}
                              className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                fechado
                                  ? 'bg-red-50/40 dark:bg-red-950/20 border-red-300/80 dark:border-red-900/70 hover:border-red-500'
                                  : 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/70 hover:border-emerald-500'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Folder
                                  className={`w-6 h-6 shrink-0 ${
                                    fechado
                                      ? 'text-red-600 dark:text-red-400 fill-red-500/20'
                                      : 'text-emerald-600 dark:text-emerald-400 fill-emerald-500/20'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#141619] dark:text-white block truncate">
                                    {item.nomePasta}
                                  </span>
                                  <span className="text-[10px] text-[#525866] dark:text-slate-400 block truncate">
                                    {item.caminhoTexto}
                                  </span>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                  fechado
                                    ? 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                }`}
                              >
                                {fechado ? 'Fechado' : 'Em aberto'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {arquivosMatch.length === 0 && pastasMatch.length === 0 && (
                    <div className="border-2 border-dashed border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-8 text-center space-y-1.5">
                      <Search className="w-7 h-7 text-slate-400 mx-auto" />
                      <p className="text-xs font-semibold text-[#141619] dark:text-white">
                        Nenhum arquivo ou pasta encontrado para "{busca}"
                      </p>
                      <p className="text-[11px] text-[#525866] dark:text-slate-400">
                        Tente pesquisar parte do nome do arquivo (ex.: "sabesp", "laudo", "contrato", "holerite").
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Nível 1: Diretório principal "Arquivo" (abre com duplo-clique) */}
                  {nivel === 'raiz' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelecionado('root_arquivo')}
                          onDoubleClick={abrirDiretorioArquivo}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              abrirDiretorioArquivo();
                            }
                          }}
                          className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex items-center justify-between gap-3 ${
                            selecionado === 'root_arquivo'
                              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-[#B91C1C] shadow-xs'
                              : 'bg-white dark:bg-[#151921] border-[#E2DFD7] dark:border-[#252B37] hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Folder className="w-10 h-10 text-amber-500 fill-amber-500/20 shrink-0" />
                            <div className="min-w-0">
                              <span className="text-sm font-bold text-[#141619] dark:text-white block truncate">
                                Arquivo
                              </span>
                              <span className="text-[11px] text-[#525866] dark:text-slate-400 block tabular-nums">
                                {contratosComPasta.length}{' '}
                                {contratosComPasta.length === 1 ? 'contrato' : 'contratos'}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              abrirDiretorioArquivo();
                            }}
                            className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-[#1C212B] hover:bg-[#B91C1C] hover:text-white text-[11px] font-semibold text-[#525866] dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                          >
                            Abrir
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-[#525866] dark:text-slate-400">
                        Dica: dê <strong>duplo-clique</strong> na pasta <strong>Arquivo</strong> acima para visualizar os contratos (<span className="text-emerald-600 dark:text-emerald-400 font-semibold">verde = em aberto</span>, <span className="text-red-600 dark:text-red-400 font-semibold">vermelho = fechado</span>).
                      </p>
                    </div>
                  )}

                  {/* Nível 2: Pastas de Contratos dentro de "Arquivo" */}
                  {nivel === 'arquivo' && (
                    <div className="space-y-4">
                      {contratosComPasta.length === 0 ? (
                        <div className="border-2 border-dashed border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-8 text-center space-y-2">
                          <Folder className="w-8 h-8 text-amber-500/70 mx-auto" />
                          <p className="text-sm font-semibold text-[#141619] dark:text-white">
                            Nenhuma pasta de contrato criada ainda
                          </p>
                          <p className="text-xs text-[#525866] dark:text-slate-400 max-w-md mx-auto">
                            As pastas (ex.: <strong>Contrato #1</strong>, <strong>Contrato #23</strong>) são criadas automaticamente assim que o contrato é aberto no checklist e o <strong>primeiro salvamento</strong> é computado.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {contratosComPasta.map((c) => {
                            const subpastasCount = (c.pastasDigitais || []).length;
                            const arquivosCount = c.anexos.length;
                            const isSel = selecionado === c.id;
                            const fechado = isContratoFechado(c);

                            return (
                              <div
                                key={c.id}
                                role="button"
                                tabIndex={0}
                                data-contrato-status={fechado ? 'fechado' : 'aberto'}
                                onClick={() => setSelecionado(c.id)}
                                onDoubleClick={() => abrirPastaContrato(c.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    abrirPastaContrato(c.id);
                                  }
                                }}
                                className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-2.5 ${
                                  fechado
                                    ? isSel
                                      ? 'bg-red-50/80 dark:bg-red-950/40 border-red-500 ring-2 ring-red-500/30'
                                      : 'bg-red-50/40 dark:bg-red-950/20 border-red-300/80 dark:border-red-900/70 hover:border-red-500'
                                    : isSel
                                      ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/30'
                                      : 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/70 hover:border-emerald-500'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Folder
                                      className={`w-8 h-8 shrink-0 ${
                                        fechado
                                          ? 'text-red-600 dark:text-red-400 fill-red-500/20'
                                          : 'text-emerald-600 dark:text-emerald-400 fill-emerald-500/20'
                                      }`}
                                    />
                                    <div className="min-w-0">
                                      <span className="text-xs sm:text-sm font-bold text-[#141619] dark:text-white block truncate">
                                        Contrato #{c.numeroOrdem}
                                      </span>
                                      <span className="text-[11px] text-[#525866] dark:text-slate-400 block truncate">
                                        {c.locatario?.nome || 'Sem locatário'}
                                      </span>
                                    </div>
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                      fechado
                                        ? 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300'
                                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                    }`}
                                  >
                                    {fechado ? 'Fechado' : 'Em aberto'}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between text-[10px] text-[#525866] dark:text-slate-400 pt-1.5 border-t border-black/5 dark:border-white/5 tabular-nums">
                                  <span>{subpastasCount} subpasta(s)</span>
                                  <span>{arquivosCount} arquivo(s)</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {contratosSemPasta > 0 && (
                        <p className="text-[11px] text-[#525866] dark:text-slate-400">
                          {contratosSemPasta} contrato(s) aguardando o primeiro salvamento no checklist para gerar a pasta em <strong>Arquivo</strong>.
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Preview inline a partir dos resultados da busca global */}
      {previewAnexo && previewAnexo.url && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewAnexo(null)}
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#151921] rounded-xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {previewAnexo.nome}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewAnexo.url}
                  download={previewAnexo.nome}
                  className="px-2.5 py-1 rounded bg-[#B91C1C] text-white text-xs font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAnexo(null)}
                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-100 dark:bg-[#0D1014]">
              {previewAnexo.tipoMime?.startsWith('image/') ? (
                <img src={previewAnexo.url} alt={previewAnexo.nome} className="max-h-[72vh] object-contain rounded" />
              ) : (
                <iframe
                  title={previewAnexo.nome}
                  src={previewAnexo.url}
                  className="w-full h-[70vh] rounded bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
