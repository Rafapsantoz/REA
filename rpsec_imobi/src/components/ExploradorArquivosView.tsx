import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Folder,
  FolderOpen,
  HardDrive,
  Search
} from 'lucide-react';
import { ContratoLocacaoCompleto } from '../types';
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

export const ExploradorArquivosView: React.FC<ExploradorArquivosViewProps> = ({
  contratos,
  onUpdateContrato
}) => {
  // 'raiz' exibe o diretório principal "Arquivo"; 'arquivo' lista as pastas Contrato #X; 'contrato' abre o contrato escolhido
  const [nivel, setNivel] = useState<'raiz' | 'arquivo' | 'contrato'>('raiz');
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [contratoIdAtivo, setContratoIdAtivo] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  const contratosComPasta = useMemo(() => {
    return contratos
      .filter(contratoPossuiPastaArquivo)
      .sort((a, b) => Number(a.numeroOrdem || 0) - Number(b.numeroOrdem || 0));
  }, [contratos]);

  const contratosSemPasta = contratos.length - contratosComPasta.length;

  const contratosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return contratosComPasta;
    return contratosComPasta.filter((c) => {
      const tituloPasta = `contrato #${c.numeroOrdem}`.toLowerCase();
      return (
        tituloPasta.includes(q) ||
        c.numeroOrdem.toLowerCase().includes(q) ||
        (c.locatario?.nome || '').toLowerCase().includes(q) ||
        (c.locador?.nome || '').toLowerCase().includes(q) ||
        (c.imovelEndereco || '').toLowerCase().includes(q)
      );
    });
  }, [busca, contratosComPasta]);

  const contratoAtivo = useMemo(
    () => contratosComPasta.find((c) => c.id === contratoIdAtivo) || null,
    [contratosComPasta, contratoIdAtivo]
  );

  const abrirDiretorioArquivo = () => {
    setNivel('arquivo');
    setContratoIdAtivo(null);
    setSelecionado(null);
  };

  const abrirPastaContrato = (id: string) => {
    setContratoIdAtivo(id);
    setNivel('contrato');
    setSelecionado(id);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-[#E2DFD7] dark:border-[#252B37]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619] dark:text-white tracking-tight">
            Pasta Digital & Arquivos
          </h1>
          <p className="text-sm text-[#525866] dark:text-slate-400 mt-1">
            Dê <strong>duplo-clique</strong> em <strong>Arquivo</strong> e depois em qualquer pasta <strong>Contrato #</strong> para gerenciar documentos e subpastas.
          </p>
        </div>

        {nivel === 'arquivo' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#525866] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar Contrato # ou locatário..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full text-xs sm:text-sm pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none focus:border-[#B91C1C]"
            />
          </div>
        )}
      </div>

      {/* Container Principal estilo Computador */}
      <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 sm:p-5 space-y-4">
        {/* Se já abriu um Contrato # específico, delega ao SessaoPastaDigital completo */}
        {nivel === 'contrato' && contratoAtivo ? (
          <SessaoPastaDigital
            contrato={contratoAtivo}
            onChangeContrato={onUpdateContrato}
            rootLabel={`Contrato #${contratoAtivo.numeroOrdem}`}
            breadcrumbPrefix={[
              {
                label: 'Computador',
                onClick: () => {
                  setNivel('raiz');
                  setContratoIdAtivo(null);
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
                {contratosComPasta.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => abrirPastaContrato(c.id)}
                    className="w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-xs text-left text-[#525866] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate font-medium">Contrato #{c.numeroOrdem}</span>
                    </span>
                    <span className="text-[10px] tabular-nums text-slate-400">
                      {c.anexos.length}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Painel principal estilo Explorer */}
            <div className="md:col-span-8 bg-slate-50 dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-4 min-h-[340px]">
              {/* Barra de endereço */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DFD7] dark:border-[#252B37]">
                <div className="flex items-center gap-1 text-xs">
                  {nivel === 'arquivo' && (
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
                    }}
                    className={`px-1.5 py-0.5 rounded flex items-center gap-1 cursor-pointer ${
                      nivel === 'raiz'
                        ? 'font-bold text-[#141619] dark:text-white'
                        : 'text-[#525866] dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Computador</span>
                  </button>

                  {nivel === 'arquivo' && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="px-1.5 py-0.5 font-bold text-[#141619] dark:text-white">
                        Arquivo
                      </span>
                    </>
                  )}
                </div>

                <span className="text-[11px] text-[#525866] dark:text-slate-400 tabular-nums">
                  {nivel === 'raiz'
                    ? '1 diretório principal'
                    : `${contratosFiltrados.length} pasta(s) de contrato`}
                </span>
              </div>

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
                    Dica: dê <strong>duplo-clique</strong> na pasta <strong>Arquivo</strong> acima para visualizar as pastas de cada contrato.
                  </p>
                </div>
              )}

              {/* Nível 2: Pastas de Contratos dentro de "Arquivo" */}
              {nivel === 'arquivo' && (
                <div className="space-y-4">
                  {contratosFiltrados.length === 0 ? (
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
                      {contratosFiltrados.map((c) => {
                        const subpastasCount = (c.pastasDigitais || []).length;
                        const arquivosCount = c.anexos.length;
                        const isSel = selecionado === c.id;
                        return (
                          <div
                            key={c.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelecionado(c.id)}
                            onDoubleClick={() => abrirPastaContrato(c.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                abrirPastaContrato(c.id);
                              }
                            }}
                            className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-2.5 ${
                              isSel
                                ? 'bg-rose-50/70 dark:bg-rose-950/30 border-[#B91C1C] shadow-xs'
                                : 'bg-white dark:bg-[#151921] border-[#E2DFD7] dark:border-[#252B37] hover:border-amber-400'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Folder className="w-8 h-8 text-amber-500 fill-amber-500/20 shrink-0" />
                                <div className="min-w-0">
                                  <span className="text-xs sm:text-sm font-bold text-[#141619] dark:text-white block truncate">
                                    Contrato #{c.numeroOrdem}
                                  </span>
                                  <span className="text-[11px] text-[#525866] dark:text-slate-400 block truncate">
                                    {c.locatario?.nome || 'Sem locatário'}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  abrirPastaContrato(c.id);
                                }}
                                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#1C212B] hover:bg-[#B91C1C] hover:text-white text-[10px] font-semibold text-[#525866] dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                              >
                                Abrir
                              </button>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-[#525866] dark:text-slate-400 pt-1.5 border-t border-[#E2DFD7]/60 dark:border-[#252B37] tabular-nums">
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
                      {contratosSemPasta} contrato(s) em abertura aguardando o primeiro salvamento no checklist para gerar a pasta correspondente em <strong>Arquivo</strong>.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
