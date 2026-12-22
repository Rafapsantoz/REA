import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Users, 
  Key, 
  Save, 
  Shield,
  Plus, 
  Trash2, 
  UploadCloud, 
  Lock
} from 'lucide-react';
import { ContratoLocacaoCompleto, Morador, Corretor, DebitoCatalogoItem } from '../types';
import { calcularProgressoAbertura, calcularProgressoEncerramento } from '../mockContratos';
import { INITIAL_CORRETORES, isMembroElegivelContrato } from '../mockCorretores';
import { maskCpf, maskRg, maskTelefone, checarEmail, checarTelefone } from '../utils/masks';
import { calcularBasePagamentoLocacao, obterComissoesContrato } from '../utils/comissoes';
import { SessaoPartesContrato } from './contrato/SessaoPartesContrato';
import { SessaoImovelCalculo } from './contrato/SessaoImovelCalculo';
import { SessaoChecklistOperacional } from './contrato/SessaoChecklistOperacional';
import { SessaoEncerramento } from './contrato/SessaoEncerramento';
import { SessaoPastaDigital } from './contrato/SessaoPastaDigital';
import { useToast } from './Toast';

interface ContratoChecklistModalProps {
  contrato: ContratoLocacaoCompleto;
  onClose: () => void;
  onUpdateContrato: (contratoAtualizado: ContratoLocacaoCompleto) => void;
  initialTab?: 'abertura' | 'encerramento' | 'anexos';
  corretores?: Corretor[];
  debitosCatalogo?: DebitoCatalogoItem[];
  onEnsureDebitoCatalogo?: (descricao: string) => void;
}

export const ContratoChecklistModal: React.FC<ContratoChecklistModalProps> = ({
  contrato: initialContrato,
  onClose,
  onUpdateContrato,
  initialTab,
  corretores = [],
  debitosCatalogo = [],
  onEnsureDebitoCatalogo
}) => {
  const { showToast } = useToast();
  const [contrato, setContrato] = useState<ContratoLocacaoCompleto>(initialContrato);
  
  const baseCorretores = corretores && corretores.length > 0 ? corretores : INITIAL_CORRETORES;
  const elegiveisContrato = baseCorretores.filter(c => isMembroElegivelContrato(c));
  const listaCorretoresDisponiveis = elegiveisContrato.length > 0 ? elegiveisContrato : baseCorretores;

  const handleToggleCorretor = (nomeCorretor: string) => {
    const atuais = Array.isArray(contrato.corretoresResponsaveis)
      ? contrato.corretoresResponsaveis
      : contrato.corretorResponsavel
        ? [contrato.corretorResponsavel]
        : [];
    if (atuais.includes(nomeCorretor)) {
      const novos = atuais.filter(c => c !== nomeCorretor);
      setContrato(prev => ({
        ...prev,
        corretoresResponsaveis: novos,
        corretorResponsavel: novos[0] || ''
      }));
    } else {
      const novos = [...atuais, nomeCorretor];
      setContrato(prev => ({
        ...prev,
        corretoresResponsaveis: novos,
        corretorResponsavel: novos[0] || ''
      }));
    }
  };
  
  // Abas internas: Abertura vs Encerramento vs Anexos
  const [activeTab, setActiveTab] = useState<'abertura' | 'encerramento' | 'anexos'>(
    initialTab || (initialContrato.processoAtivo === 'encerramento' ? 'encerramento' : 'abertura')
  );

  // Estados de cálculo
  const progressoAbertura = calcularProgressoAbertura(contrato);
  const progressoEncerramento = calcularProgressoEncerramento(contrato);

  // Adicionar novo morador
  const [novoMoradorNome, setNovoMoradorNome] = useState('');
  const [novoMoradorVinculo, setNovoMoradorVinculo] = useState('Filho');
  const [novoMoradorCpf, setNovoMoradorCpf] = useState('');
  const [novoMoradorRg, setNovoMoradorRg] = useState('');
  const [novoMoradorTelefone, setNovoMoradorTelefone] = useState('');
  const [novoMoradorEmail, setNovoMoradorEmail] = useState('');
  const [novoMoradorDocEntregue, setNovoMoradorDocEntregue] = useState(true);
  const [mostrarAddMorador, setMostrarAddMorador] = useState(false);

  const garantirPastaArquivo = (c: ContratoLocacaoCompleto) => {
    if (c.checklistAbertura.pastaArquivoCriada) {
      return { atualizado: c, acabouDeCriarPasta: false };
    }
    return {
      atualizado: {
        ...c,
        checklistAbertura: {
          ...c.checklistAbertura,
          pastaArquivoCriada: true
        }
      },
      acabouDeCriarPasta: true
    };
  };

  const handleSalvar = () => {
    const { atualizado: comPasta, acabouDeCriarPasta } = garantirPastaArquivo(contrato);
    const atualizado = { ...comPasta };
    const progAberturaAtual = calcularProgressoAbertura(atualizado);
    let ativadoAgora = false;

    // Se estiver na aba de encerramento ou em processo ativo de encerramento (e não estiver arquivado/encerrado),
    // ao salvar ele passa a constar com status pendente de fechamento!
    if ((activeTab === 'encerramento' || contrato.processoAtivo === 'encerramento') && contrato.status !== 'encerrado') {
      atualizado.processoAtivo = 'encerramento';
      atualizado.status = 'pendente';
    } else if (atualizado.status === 'pendente' && progAberturaAtual.estaAptoParaAtivar) {
      atualizado.status = 'ativo';
      atualizado.processoAtivo = 'abertura';
      ativadoAgora = true;
    }

    setContrato(atualizado);
    onUpdateContrato(atualizado);

    if (ativadoAgora) {
      showToast(
        `Contrato nº ${contrato.numeroOrdem} salvo e ativado automaticamente (100% da abertura concluída)!`,
        'success'
      );
    } else if (acabouDeCriarPasta) {
      showToast(
        `Contrato nº ${contrato.numeroOrdem} salvo e pasta "Contrato #${contrato.numeroOrdem}" criada em Arquivo!`,
        'success'
      );
    } else if (atualizado.processoAtivo === 'encerramento' && atualizado.status === 'pendente') {
      showToast(`Contrato nº ${contrato.numeroOrdem} salvo com Pendências de Fechamento (${progressoEncerramento.concluidos}/${progressoEncerramento.total} etapas).`, 'info');
    } else {
      showToast(`Informações do Contrato nº ${contrato.numeroOrdem} salvas com sucesso!`, 'success');
    }
  };

  const resolverAlvoPendenciaAbertura = (pendencia: string): string | null => {
    if (pendencia.includes('Locador/Proprietário')) return 'pendencia-doc-locador';
    if (pendencia.includes('Análise de Crédito')) return 'pendencia-analise-credito';
    if (
      pendencia.includes('Locatário') ||
      pendencia.includes('Estado Civil') ||
      pendencia.includes('Endereço') ||
      pendencia.includes('Renda')
    ) {
      return 'pendencia-doc-locatario';
    }
    if (pendencia.includes('Fotos do imóvel')) return 'pendencia-fotos-imovel';
    if (pendencia.includes('garantidores')) return 'pendencia-garantidores';
    if (pendencia.includes('Nota Promissória')) return 'pendencia-nota-promissoria';
    if (pendencia.includes('Seguradora')) return 'pendencia-seguradora';
    if (pendencia.startsWith('Água')) return 'pendencia-agua';
    if (pendencia.startsWith('Luz')) return 'pendencia-luz';
    if (pendencia.includes('Vistoria')) return 'pendencia-vistoria';
    if (pendencia.includes('Elaboração de Contrato')) return 'pendencia-contrato-locacao';
    if (pendencia.includes('Contrato Prestador')) return 'pendencia-contrato-prestador';
    if (pendencia.includes('Lançado no Programa')) return 'pendencia-lancado-programa';
    return null;
  };

  const handleIrParaProximaPendencia = () => {
    if (progressoAbertura.pendencias.length === 0) return;
    if (activeTab !== 'abertura') {
      setActiveTab('abertura');
    }

    setTimeout(() => {
      const candidatos = progressoAbertura.pendencias
        .map((label) => {
          const id = resolverAlvoPendenciaAbertura(label);
          const el = id ? document.getElementById(id) : null;
          return el ? { label, el } : null;
        })
        .filter((item): item is { label: string; el: HTMLElement } => Boolean(item));

      if (candidatos.length === 0) {
        showToast(`Pendência: ${progressoAbertura.pendencias[0]}`, 'info');
        return;
      }

      candidatos.sort((a, b) => {
        if (a.el === b.el) return 0;
        return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });

      const proximo = candidatos[0];
      proximo.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      proximo.el.classList.add('ring-2', 'ring-amber-500', 'ring-offset-2');
      setTimeout(() => {
        proximo.el.classList.remove('ring-2', 'ring-amber-500', 'ring-offset-2');
      }, 2200);
      showToast(`Próxima pendência: ${proximo.label}`, 'info');
    }, activeTab !== 'abertura' ? 80 : 10);
  };

  // Transição de Status: Ativar Contrato
  const handleAtivarContrato = () => {
    if (!progressoAbertura.estaAptoParaAtivar) {
      showToast(`Faltam ${progressoAbertura.total - progressoAbertura.concluidos} etapas obrigatórias para ativar o contrato!`, 'error');
      return;
    }

    const { atualizado: comPasta } = garantirPastaArquivo(contrato);
    const atualizado: ContratoLocacaoCompleto = {
      ...comPasta,
      status: 'ativo',
      processoAtivo: 'abertura'
    };
    setContrato(atualizado);
    onUpdateContrato(atualizado);
    showToast(`O Contrato nº ${contrato.numeroOrdem} agora está 100% ativo e as chaves foram liberadas.`, 'success');
  };

  // Iniciar Processo de Encerramento (coloca em pendente de fechamento)
  const handleIniciarEncerramento = () => {
    const { atualizado: comPasta } = garantirPastaArquivo(contrato);
    const atualizado: ContratoLocacaoCompleto = {
      ...comPasta,
      status: 'pendente',
      processoAtivo: 'encerramento'
    };
    setContrato(atualizado);
    setActiveTab('encerramento');
    onUpdateContrato(atualizado);
    showToast("Processo de Rescisão Iniciado. O contrato agora consta com Pendências de Fechamento.", 'info');
  };

  // Finalizar e Encerrar Contrato Definitivamente
  const handleConcluirEncerramento = () => {
    if (!progressoEncerramento.estaAptoParaEncerrar) {
      showToast(`Faltam ${progressoEncerramento.total - progressoEncerramento.concluidos} etapas para a quitação final!`, 'error');
      return;
    }

    const { atualizado: comPasta } = garantirPastaArquivo(contrato);
    const atualizado: ContratoLocacaoCompleto = {
      ...comPasta,
      status: 'encerrado'
    };
    setContrato(atualizado);
    onUpdateContrato(atualizado);
    showToast(`O Contrato nº ${contrato.numeroOrdem} foi arquivado com todas as quitações e baixas concluídas.`, 'success');
  };

  // Adicionar Morador
  const handleAdicionarMorador = () => {
    if (!novoMoradorNome.trim()) {
      showToast("Informe o nome do morador.", 'error');
      return;
    }
    if (checarTelefone(novoMoradorTelefone) === 'invalido') {
      showToast("Telefone do morador incompleto. Informe DDD + número.", 'error');
      return;
    }
    if (checarEmail(novoMoradorEmail) === 'invalido') {
      showToast("E-mail do morador inválido.", 'error');
      return;
    }
    const novo: Morador = {
      id: `mor_${Date.now()}`,
      nome: novoMoradorNome,
      vinculo: novoMoradorVinculo,
      cpf: novoMoradorCpf || "Não informado",
      rg: novoMoradorRg || "Não informado",
      telefone: novoMoradorTelefone.trim() || undefined,
      email: novoMoradorEmail.trim() || undefined,
      documentosAnexados: novoMoradorDocEntregue
    };
    const novosMoradores = [...contrato.moradores, novo];
    const todosDocsOk = novosMoradores.every(m => m.documentosAnexados !== false);
    setContrato({
      ...contrato,
      moradores: novosMoradores,
      checklistAbertura: {
        ...contrato.checklistAbertura,
        docMoradores: todosDocsOk
      }
    });
    setNovoMoradorNome('');
    setNovoMoradorCpf('');
    setNovoMoradorRg('');
    setNovoMoradorTelefone('');
    setNovoMoradorEmail('');
    setNovoMoradorDocEntregue(true);
    setMostrarAddMorador(false);
    showToast(`${novo.nome} vinculado ao imóvel com sucesso.`, 'success');
  };

  const handleToggleDocMorador = (id: string) => {
    const novosMoradores = contrato.moradores.map(m =>
      m.id === id ? { ...m, documentosAnexados: !m.documentosAnexados } : m
    );
    const todosDocsOk = novosMoradores.length === 0 || novosMoradores.every(m => Boolean(m.documentosAnexados));
    setContrato({
      ...contrato,
      moradores: novosMoradores,
      checklistAbertura: {
        ...contrato.checklistAbertura,
        docMoradores: todosDocsOk
      }
    });
  };

  // Remover Morador
  const handleRemoverMorador = (id: string) => {
    const novosMoradores = contrato.moradores.filter(m => m.id !== id);
    setContrato({
      ...contrato,
      moradores: novosMoradores
    });
  };

  const handleToggleComissaoPagaModal = (nomeCorretor: string) => {
    const atual = Boolean(contrato.comissoesPagas?.[nomeCorretor]);
    setContrato(prev => ({
      ...prev,
      comissoesPagas: {
        ...(prev.comissoesPagas || {}),
        [nomeCorretor]: !atual
      }
    }));
  };

  // Rolar para o topo ao abrir o contrato em tela inteira
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [initialContrato.id]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
          <span>Voltar para Contratos</span>
        </button>
      </div>

      <div
        role="region"
        aria-labelledby="checklist-modal-title"
        className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl w-full shadow-sm flex flex-col overflow-hidden"
      >
        {/* CABEÇALHO DO MODAL */}
        <div className="p-5 sm:p-6 bg-[#F7F6F2] dark:bg-[#0D1014] border-b border-[#E2DFD7] dark:border-[#252B37] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-[#B91C1C] text-white flex items-center justify-center font-display font-bold text-lg tabular-nums shrink-0">
              #{contrato.numeroOrdem}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="checklist-modal-title" className="font-display text-xl font-bold text-[#141619] dark:text-white">
                  Contrato de locação nº {contrato.numeroOrdem}
                </h2>
                {contrato.status === 'ativo' && contrato.processoAtivo !== 'encerramento' && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                    Ativo e regular
                  </span>
                )}
                {contrato.status === 'pendente' && (
                  contrato.processoAtivo === 'encerramento' ? (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-orange-50 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border border-orange-200 dark:border-orange-800/70 flex items-center gap-1 tabular-nums">
                      <Lock className="w-3 h-3" />
                      Em fechamento ({progressoEncerramento.concluidos}/{progressoEncerramento.total})
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3 h-3" />
                      Em abertura ({progressoAbertura.concluidos}/{progressoAbertura.total})
                    </span>
                  )
                )}
                {contrato.processoAtivo === 'encerramento' && contrato.status === 'ativo' && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-orange-50 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border border-orange-200 dark:border-orange-800/70 flex items-center gap-1 tabular-nums">
                    <Lock className="w-3 h-3" />
                    Rescisão iniciada ({progressoEncerramento.concluidos}/{progressoEncerramento.total})
                  </span>
                )}
                {contrato.status === 'encerrado' && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-[#B91C1C] dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800/70">
                    Encerrado e arquivado
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#525866] dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5">
                <span>
                  <strong className="text-[#141619] dark:text-slate-200">Locador:</strong> {contrato.locador.nome}
                  {contrato.locador.conjuge?.nome && (
                    <span className="text-[#B91C1C] dark:text-red-400 ml-1 font-medium">
                      (cônjuge: {contrato.locador.conjuge.nome})
                    </span>
                  )}
                </span>
                <span>
                  <strong className="text-[#141619] dark:text-slate-200">Inquilino:</strong> {contrato.locatario.nome}
                  {contrato.locatariosAdicionais && contrato.locatariosAdicionais.length > 0 && (
                    <span className="text-[#525866] dark:text-slate-300 ml-1 font-medium">
                      (+{contrato.locatariosAdicionais.length} co-locatário{contrato.locatariosAdicionais.length > 1 ? 's' : ''})
                    </span>
                  )}
                </span>
                <span className="tabular-nums"><strong className="text-[#141619] dark:text-slate-200">Aluguel:</strong> R$ {contrato.valores.aluguel.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="text-[#B91C1C] dark:text-red-400 font-medium">
                  <strong>Corretores:</strong> {contrato.corretoresResponsaveis?.length ? contrato.corretoresResponsaveis.join(', ') : contrato.corretorResponsavel || 'Nenhum vinculado'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSalvar}
              className="px-4 py-2 bg-[#EFECE6] dark:bg-[#1C212B] hover:bg-[#E2DFD7] dark:hover:bg-[#252B37] text-[#141619] dark:text-slate-200 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
              <span>Salvar alterações</span>
            </button>
          </div>
        </div>

        {/* BARRA DE PROGRESSO & TRANSIÇÃO DE STATUS */}
        <div className="px-6 py-4 bg-white dark:bg-[#151921] border-b border-[#E2DFD7] dark:border-[#252B37] flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[260px]">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5 font-semibold tabular-nums">
              <span className="text-[#525866] dark:text-slate-300">
                {activeTab === 'abertura' ? (
                  <>Checklist de abertura ({progressoAbertura.concluidos}/{progressoAbertura.total} concluídos)</>
                ) : (
                  <>Checklist de encerramento ({progressoEncerramento.concluidos}/{progressoEncerramento.total} concluídos)</>
                )}
              </span>
              <span className={activeTab === 'abertura'
                ? (progressoAbertura.estaAptoParaAtivar ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-amber-700 dark:text-amber-400 font-bold')
                : (progressoEncerramento.estaAptoParaEncerrar ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-orange-700 dark:text-orange-400 font-bold')
              }>
                {activeTab === 'abertura' ? `${progressoAbertura.porcentagem}%` : `${progressoEncerramento.porcentagem}%`}
              </span>
            </div>
            <div className="w-full bg-[#EFECE6] dark:bg-[#0D1014] h-2 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  activeTab === 'abertura'
                    ? (progressoAbertura.estaAptoParaAtivar ? 'bg-emerald-600' : 'bg-amber-500')
                    : (progressoEncerramento.estaAptoParaEncerrar ? 'bg-emerald-600' : 'bg-orange-500')
                }`}
                style={{ width: `${activeTab === 'abertura' ? progressoAbertura.porcentagem : progressoEncerramento.porcentagem}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {contrato.status === 'pendente' && (() => {
              const faltam = progressoAbertura.total - progressoAbertura.concluidos;
              return (
                <button
                  type="button"
                  onClick={
                    progressoAbertura.estaAptoParaAtivar
                      ? handleAtivarContrato
                      : handleIrParaProximaPendencia
                  }
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                    progressoAbertura.estaAptoParaAtivar
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/70'
                  }`}
                  title={
                    progressoAbertura.estaAptoParaAtivar
                      ? 'Liberar ativação e entrega de chaves'
                      : 'Clique para ir até a próxima pendência da abertura'
                  }
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {progressoAbertura.estaAptoParaAtivar
                      ? 'Ativar contrato e liberar chaves'
                      : faltam === 1
                        ? 'Falta 1 item para ativar'
                        : `Faltam ${faltam} itens para ativar`}
                  </span>
                </button>
              );
            })()}

            {contrato.status === 'ativo' && (
              <>
                {(activeTab === 'encerramento' || contrato.processoAtivo === 'encerramento') ? (
                  <button
                    type="button"
                    onClick={handleConcluirEncerramento}
                    disabled={!progressoEncerramento.estaAptoParaEncerrar}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
                      progressoEncerramento.estaAptoParaEncerrar
                        ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer'
                        : 'bg-[#EFECE6] dark:bg-[#1C212B] text-[#525866] dark:text-slate-500 cursor-not-allowed opacity-75'
                    }`}
                    title={!progressoEncerramento.estaAptoParaEncerrar ? "Complete as 13 etapas de rescisão para encerrar o contrato" : "Finalizar encerramento do contrato"}
                  >
                    <Lock className="w-4 h-4" />
                    <span>{progressoEncerramento.estaAptoParaEncerrar ? "Concluir encerramento definitivo" : `Faltam ${progressoEncerramento.total - progressoEncerramento.concluidos} etapas`}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleIniciarEncerramento}
                    className="px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-[#B91C1C] dark:text-red-300 border border-red-200 dark:border-red-900/60 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Ir para o checklist de rescisão e encerramento"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Iniciar rescisão</span>
                  </button>
                )}
              </>
            )}

            {contrato.status === 'encerrado' && (
              <span className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#EFECE6] dark:bg-[#1C212B] text-[#525866] dark:text-slate-300 flex items-center gap-1.5 border border-[#E2DFD7] dark:border-[#252B37]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Contrato encerrado</span>
              </span>
            )}
          </div>
        </div>

        {/* NAVEGAÇÃO DE ABAS INTERNAS */}
        <div role="tablist" aria-label="Etapas do contrato" className="flex border-b border-[#E2DFD7] dark:border-[#252B37] bg-white dark:bg-[#151921] px-6 overflow-x-auto">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'abertura'}
            onClick={() => setActiveTab('abertura')}
            className={`py-3 px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'abertura'
                ? 'border-[#B91C1C] text-[#141619] dark:text-white'
                : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Abertura ({progressoAbertura.total} etapas)</span>
            <span className="text-xs px-2 py-0.5 rounded bg-[#EFECE6] dark:bg-[#1C212B] text-[#141619] dark:text-slate-300 font-semibold tabular-nums">
              {progressoAbertura.concluidos}/{progressoAbertura.total}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'encerramento'}
            onClick={() => setActiveTab('encerramento')}
            className={`py-3 px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'encerramento'
                ? 'border-[#B91C1C] text-[#141619] dark:text-white'
                : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Encerramento (13 etapas)</span>
            {contrato.processoAtivo === 'encerramento' && (
              <span className="w-2 h-2 rounded-full bg-[#B91C1C]" aria-label="Processo em andamento"></span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'anexos'}
            onClick={() => setActiveTab('anexos')}
            className={`py-3 px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'anexos'
                ? 'border-[#B91C1C] text-[#141619] dark:text-white'
                : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>Pasta digital e anexos</span>
            <span className="text-xs px-2 py-0.5 rounded bg-[#EFECE6] dark:bg-[#1C212B] text-[#141619] dark:text-slate-300 font-semibold tabular-nums">
              {contrato.anexos.length}
            </span>
          </button>
        </div>

        {/* CONTEÚDO PRINCIPAL */}
        <div className="p-4 sm:p-6 space-y-6">

          {/* ========================================================= */}
          {/* ABA 1: PROCESSO DE ABERTURA (18 ETAPAS MAPEADAS)          */}
          {/* ========================================================= */}
          {activeTab === 'abertura' && (
            <div className="space-y-6">
              {/* SESSÃO 1 & 2: INTERESSADO, PROPRIETÁRIO, CÔNJUGES, PJ, DOCS, RENDA, CRÉDITO & WHATSAPP */}
              <SessaoPartesContrato
                contrato={contrato}
                onChangeContrato={setContrato}
                onSalvarAgora={(contratoAtualizado) => {
                  const { atualizado: comPasta } = garantirPastaArquivo(contratoAtualizado);
                  setContrato(comPasta);
                  onUpdateContrato(comPasta);
                  showToast('Alterações do WhatsApp salvas no contrato!', 'success');
                }}
                extraLocatarioSlot={
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Moradores adicionais no imóvel ({contrato.moradores.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMostrarAddMorador(!mostrarAddMorador)}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar Morador</span>
                      </button>
                    </div>

                    {mostrarAddMorador && (
                      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-rose-200 dark:border-rose-900/50 space-y-2.5 animate-fade-in">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Nome do Morador *"
                            value={novoMoradorNome}
                            onChange={(e) => setNovoMoradorNome(e.target.value)}
                            className="text-xs p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          />
                          <select
                            value={novoMoradorVinculo}
                            onChange={(e) => setNovoMoradorVinculo(e.target.value)}
                            className="text-xs p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            <option value="Filho">Filho</option>
                            <option value="Filha">Filha</option>
                            <option value="Cônjuge">Cônjuge</option>
                            <option value="Mãe ou pai">Mãe ou pai</option>
                            <option value="Parente">Outro Parente</option>
                            <option value="Outro">Outro</option>
                          </select>
                          <div>
                            <input
                              type="tel"
                              maxLength={15}
                              placeholder="Telefone de contato"
                              value={novoMoradorTelefone}
                              onChange={(e) => setNovoMoradorTelefone(maskTelefone(e.target.value))}
                              className={`w-full text-xs p-2 rounded bg-white dark:bg-slate-900 border tabular-nums ${
                                checarTelefone(novoMoradorTelefone) === 'invalido'
                                  ? 'border-rose-400 dark:border-rose-700'
                                  : checarTelefone(novoMoradorTelefone) === 'valido'
                                    ? 'border-emerald-400 dark:border-emerald-700'
                                    : 'border-slate-200 dark:border-slate-700'
                              }`}
                            />
                          </div>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={14}
                            placeholder="CPF"
                            value={novoMoradorCpf}
                            onChange={(e) => setNovoMoradorCpf(maskCpf(e.target.value))}
                            className="text-xs p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums self-start"
                          />
                          <input
                            type="text"
                            maxLength={20}
                            placeholder="RG / CIN"
                            value={novoMoradorRg}
                            onChange={(e) => setNovoMoradorRg(maskRg(e.target.value))}
                            className="text-xs p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums self-start"
                          />
                          <div>
                            <input
                              type="email"
                              placeholder="Endereço de E-mail"
                              value={novoMoradorEmail}
                              onChange={(e) => setNovoMoradorEmail(e.target.value)}
                              className={`w-full text-xs p-2 rounded bg-white dark:bg-slate-900 border ${
                                checarEmail(novoMoradorEmail) === 'invalido'
                                  ? 'border-rose-400 dark:border-rose-700'
                                  : checarEmail(novoMoradorEmail) === 'valido'
                                    ? 'border-emerald-400 dark:border-emerald-700'
                                    : 'border-slate-200 dark:border-slate-700'
                              }`}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={novoMoradorDocEntregue}
                              onChange={(e) => setNovoMoradorDocEntregue(e.target.checked)}
                              className="rounded text-emerald-600 w-4 h-4"
                            />
                            <span>Documento (RG/CPF ou CNH) entregue</span>
                          </label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setMostrarAddMorador(false)}
                              className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={handleAdicionarMorador}
                              className="px-3 py-1 bg-emerald-600 text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Salvar Morador
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {contrato.moradores.length > 0 && (
                      <div className="space-y-1.5">
                        {contrato.moradores.map((m) => (
                          <div
                            key={m.id}
                            className="p-2 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${m.documentosAnexados ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                              <span className="text-xs font-bold text-slate-900 dark:text-white">{m.nome}</span>
                              <span className="text-[11px] text-slate-500">
                                ({m.vinculo}) • CPF: {m.cpf} • RG: {m.rg}
                                {m.telefone ? ` • Tel: ${m.telefone}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <label className={`text-[11px] font-semibold px-2 py-0.5 rounded border flex items-center gap-1 cursor-pointer ${
                                m.documentosAnexados
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              }`}>
                                <input
                                  type="checkbox"
                                  checked={Boolean(m.documentosAnexados)}
                                  onChange={() => handleToggleDocMorador(m.id)}
                                  className="rounded text-emerald-600 w-3.5 h-3.5"
                                />
                                <span>{m.documentosAnexados ? 'Doc. OK' : 'Doc. pendente'}</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => handleRemoverMorador(m.id)}
                                className="p-1 text-slate-400 hover:text-red-500 rounded cursor-pointer"
                                title="Remover morador"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                }
              />

              {/* SESSÃO 3: IMÓVEL, FOTO DO IMÓVEL & CÁLCULO COMPOSTO DO ALUGUEL */}
              <SessaoImovelCalculo
                contrato={contrato}
                onChangeContrato={setContrato}
                debitosCatalogo={debitosCatalogo}
                onEnsureDebitoCatalogo={onEnsureDebitoCatalogo}
              />

              {/* SESSÃO 4 A 9: GARANTIDOR, PAGAMENTO DE COMISSÃO (INVERTIDO), ÁGUA E LUZ, LAUDO, CONTRATO, PRESTADOR & LANÇADO */}
              <SessaoChecklistOperacional
                contrato={contrato}
                onChangeContrato={setContrato}
                afterGarantidorSlot={(() => {
                  const baseInfo = calcularBasePagamentoLocacao(contrato.valores);
                  const comissoes = obterComissoesContrato(contrato, corretores);
                  const selecionados = Array.isArray(contrato.corretoresResponsaveis)
                    ? contrato.corretoresResponsaveis
                    : contrato.corretorResponsavel
                      ? [contrato.corretorResponsavel]
                      : [];
                  return (
                    <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                            <Shield className="w-4 h-4 text-rose-500" />
                            Pagamento de comissão
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5 tabular-nums">
                            Base de cálculo: R$ {baseInfo.baseComissao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            {baseInfo.usaPercentualPrimeiraLocacao
                              ? ` (${baseInfo.pctPrimeiraLocacao}% sobre aluguel base de R$ ${(contrato.valores.aluguel || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
                              : ' (100% da base do aluguel)'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">
                          Campo opcional — clique para vincular/desvincular ou marcar como Pago
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {listaCorretoresDisponiveis.map(c => {
                          const isSelected = selecionados.includes(c.nome);

                          return (
                            <button
                              type="button"
                              key={c.id || c.nome}
                              onClick={() => handleToggleCorretor(c.nome)}
                              className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 shadow-sm ring-1 ring-rose-400'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                                  isSelected ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                }`}>
                                  {c.nome.charAt(0)}
                                </div>
                                <div className="min-w-0 truncate">
                                  <p className={`text-xs truncate ${isSelected ? 'font-bold text-rose-950 dark:text-rose-100' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                                    {c.nome}
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-medium">
                                    {c.creci ? `CRECI ${c.creci}` : c.cargo}
                                  </p>
                                </div>
                              </div>
                              <span className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                                isSelected ? 'bg-rose-600 text-white' : 'border border-slate-300 dark:border-slate-600'
                              }`}>
                                {isSelected ? '✓' : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {comissoes.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            Comissão calculada:
                          </span>
                          {comissoes.map((com) => (
                            <button
                              key={com.nome}
                              type="button"
                              onClick={() => handleToggleComissaoPagaModal(com.nome)}
                              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
                                com.pago
                                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                              }`}
                            >
                              <span>{com.nome}</span>
                              <span className="opacity-75 text-[11px]">({com.regraLabel})</span>
                              {com.valor !== null && (
                                <span>R$ {com.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                              )}
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${com.pago ? 'bg-emerald-700 text-white' : 'bg-amber-600 text-white'}`}>
                                {com.pago ? 'Pago' : 'A pagar'}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Observação do pagamento
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Observações sobre cálculo, rateio ou pagamento de comissão..."
                          value={contrato.obsComissao || ''}
                          onChange={(e) => setContrato(prev => ({ ...prev, obsComissao: e.target.value }))}
                          className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-none"
                        />
                      </div>
                    </div>
                  );
                })()}
              />

            </div>
          )}

          {/* ========================================================= */}
          {/* ABA 2: PROCESSO DE ENCERRAMENTO (13 ETAPAS MAPEADAS)       */}
          {/* ========================================================= */}
          {activeTab === 'encerramento' && (
            <SessaoEncerramento
              contrato={contrato}
              onChangeContrato={setContrato}
              progressoEncerramento={progressoEncerramento}
              onConcluirEncerramento={handleConcluirEncerramento}
            />
          )}

          {/* ========================================================= */}
          {/* ABA 3: PASTA DIGITAL & ANEXOS (ESTRUTURA DE DIRETÓRIOS)   */}
          {/* ========================================================= */}
          {activeTab === 'anexos' && (
            <div className="space-y-3">
              <SessaoPastaDigital
                contrato={contrato}
                onChangeContrato={(atualizado) => {
                  const { atualizado: comPasta } = garantirPastaArquivo(atualizado);
                  setContrato(comPasta);
                  onUpdateContrato(comPasta);
                }}
                rootLabel={`Contrato #${contrato.numeroOrdem}`}
                breadcrumbPrefix={[{ label: 'Arquivo' }]}
              />
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
