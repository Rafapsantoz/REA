import React, { useState, useEffect } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  FileText, 
  Users, 
  Droplet, 
  Zap, 
  Shield, 
  DollarSign, 
  Camera, 
  Key, 
  Home, 
  Send, 
  Save, 
  ChevronRight, 
  Plus, 
  Trash2, 
  UploadCloud, 
  Download, 
  Eye, 
  Flame, 
  CheckSquare, 
  Square,
  Lock,
  ArrowRight
} from 'lucide-react';
import { ContratoLocacaoCompleto, Morador, AnexoArquivo, Corretor } from '../types';
import { calcularProgressoAbertura, calcularProgressoEncerramento } from '../mockContratos';
import { INITIAL_CORRETORES, isMembroElegivelContrato } from '../mockCorretores';
import { maskCpf, maskRg, maskTelefone, maskData, checarEmail, checarTelefone } from '../utils/masks';
import { obterComissoesContrato } from '../utils/comissoes';
import { SessaoPartesContrato } from './contrato/SessaoPartesContrato';
import { SessaoImovelCalculo } from './contrato/SessaoImovelCalculo';
import { useToast } from './Toast';

interface ContratoChecklistModalProps {
  contrato: ContratoLocacaoCompleto;
  onClose: () => void;
  onUpdateContrato: (contratoAtualizado: ContratoLocacaoCompleto) => void;
  initialTab?: 'abertura' | 'encerramento' | 'anexos';
  corretores?: Corretor[];
}

export const ContratoChecklistModal: React.FC<ContratoChecklistModalProps> = ({
  contrato: initialContrato,
  onClose,
  onUpdateContrato,
  initialTab,
  corretores = []
}) => {
  const { showToast } = useToast();
  const [contrato, setContrato] = useState<ContratoLocacaoCompleto>(initialContrato);
  
  const baseCorretores = corretores && corretores.length > 0 ? corretores : INITIAL_CORRETORES;
  const elegiveisContrato = baseCorretores.filter(c => isMembroElegivelContrato(c));
  const listaCorretoresDisponiveis = elegiveisContrato.length > 0 ? elegiveisContrato : baseCorretores;

  const handleToggleCorretor = (nomeCorretor: string) => {
    const atuais = contrato.corretoresResponsaveis || (contrato.corretorResponsavel ? [contrato.corretorResponsavel] : ['Manoel Jerônimo']);
    if (atuais.includes(nomeCorretor)) {
      if (atuais.length <= 1) {
        showToast("O contrato precisa ter ao menos um corretor responsável.", 'error');
        return;
      }
      const novos = atuais.filter(c => c !== nomeCorretor);
      setContrato(prev => ({
        ...prev,
        corretoresResponsaveis: novos,
        corretorResponsavel: novos[0] || prev.corretorResponsavel
      }));
    } else {
      const novos = [...atuais, nomeCorretor];
      setContrato(prev => ({
        ...prev,
        corretoresResponsaveis: novos,
        corretorResponsavel: novos[0] || prev.corretorResponsavel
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
  const [novoMoradorVinculo, setNovoMoradorVinculo] = useState('Filho(a)');
  const [novoMoradorCpf, setNovoMoradorCpf] = useState('');
  const [novoMoradorRg, setNovoMoradorRg] = useState('');
  const [novoMoradorTelefone, setNovoMoradorTelefone] = useState('');
  const [novoMoradorEmail, setNovoMoradorEmail] = useState('');
  const [novoMoradorDocEntregue, setNovoMoradorDocEntregue] = useState(true);
  const [mostrarAddMorador, setMostrarAddMorador] = useState(false);

  const handleSalvar = () => {
    let atualizado = { ...contrato };
    // Se estiver na aba de encerramento ou em processo ativo de encerramento (e não estiver arquivado/encerrado),
    // ao salvar ele passa a constar com status pendente de fechamento!
    if ((activeTab === 'encerramento' || contrato.processoAtivo === 'encerramento') && contrato.status !== 'encerrado') {
      atualizado.processoAtivo = 'encerramento';
      atualizado.status = 'pendente';
      setContrato(atualizado);
    }
    onUpdateContrato(atualizado);
    
    if (atualizado.processoAtivo === 'encerramento' && atualizado.status === 'pendente') {
      showToast(`Contrato nº ${contrato.numeroOrdem} salvo com Pendências de Fechamento (${progressoEncerramento.concluidos}/${progressoEncerramento.total} etapas).`, 'info');
    } else {
      showToast(`Informações do Contrato nº ${contrato.numeroOrdem} salvas com sucesso!`, 'success');
    }
  };

  // Transição de Status: Ativar Contrato
  const handleAtivarContrato = () => {
    if (!progressoAbertura.estaAptoParaAtivar) {
      showToast(`Faltam ${progressoAbertura.total - progressoAbertura.concluidos} etapas obrigatórias para ativar o contrato!`, 'error');
      return;
    }

    const atualizado: ContratoLocacaoCompleto = {
      ...contrato,
      status: 'ativo',
      processoAtivo: 'abertura'
    };
    setContrato(atualizado);
    onUpdateContrato(atualizado);
    showToast(`O Contrato nº ${contrato.numeroOrdem} agora está 100% ativo e as chaves foram liberadas.`, 'success');
  };

  // Iniciar Processo de Encerramento (coloca em pendente de fechamento)
  const handleIniciarEncerramento = () => {
    const atualizado: ContratoLocacaoCompleto = {
      ...contrato,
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

    const atualizado: ContratoLocacaoCompleto = {
      ...contrato,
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

  // Simular upload de novo anexo
  const handleSimularUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const novoAnexo: AnexoArquivo = {
        id: `anx_${Date.now()}`,
        nome: file.name,
        categoria: 'comprovante',
        tamanho: `${(file.size / 1024).toFixed(0)} KB`,
        dataUpload: new Date().toLocaleDateString('pt-BR')
      };
      setContrato({
        ...contrato,
        anexos: [novoAnexo, ...contrato.anexos]
      });
      showToast(`${file.name} foi adicionado à pasta digital do contrato.`, 'success');
    }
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

  // Fechar com ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checklist-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0D1014]/75 backdrop-blur-xs flex justify-center p-2 sm:p-4 md:p-6 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-scale-up"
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
                <span className="tabular-nums"><strong className="text-[#141619] dark:text-slate-200">Aluguel:</strong> R$ {contrato.valores.aluguel.toLocaleString('pt-BR')}</span>
                <span className="text-[#B91C1C] dark:text-red-400 font-medium">
                  <strong>Corretores:</strong> {contrato.corretoresResponsaveis?.join(', ') || contrato.corretorResponsavel || 'Manoel Jerônimo'}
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
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela"
              className="p-2 text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white rounded-lg hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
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
            {contrato.status === 'pendente' && (
              <button
                type="button"
                onClick={handleAtivarContrato}
                disabled={!progressoAbertura.estaAptoParaAtivar}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors ${
                  progressoAbertura.estaAptoParaAtivar
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                    : 'bg-[#EFECE6] dark:bg-[#1C212B] text-[#525866] dark:text-slate-500 cursor-not-allowed opacity-75'
                }`}
                title={!progressoAbertura.estaAptoParaAtivar ? "Complete os 25 itens da abertura para liberar a ativação" : "Liberar ativação e entrega de chaves"}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{progressoAbertura.estaAptoParaAtivar ? "Ativar contrato e liberar chaves" : `Faltam ${progressoAbertura.total - progressoAbertura.concluidos} itens para ativar`}</span>
              </button>
            )}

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
            <span>Abertura (25 etapas)</span>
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

        {/* CONTEÚDO PRINCIPAL COM SCROLL */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* ========================================================= */}
          {/* ABA 1: PROCESSO DE ABERTURA (25 ETAPAS MAPEADAS)          */}
          {/* ========================================================= */}
          {activeTab === 'abertura' && (
            <div className="space-y-6">

              {/* BLOCO 0: CORRETORES RESPONSÁVEIS & COMISSÕES */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-rose-500" />
                    0. Corretores Responsáveis & Comissões (Regra 1º Aluguel c/ Desc. 5%)
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    Clique no corretor para vincular/desvincular ou marque se a comissão já foi paga
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {listaCorretoresDisponiveis.map(c => {
                    const selecionados = contrato.corretoresResponsaveis || (contrato.corretorResponsavel ? [contrato.corretorResponsavel] : ['Manoel Jerônimo']);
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

                {/* Resumo de Comissões Calculadas e Status Pago/A Pagar */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Comissão calculada:
                  </span>
                  {obterComissoesContrato(contrato, corretores).map((com) => (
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
              </div>

              {/* SESSÃO 1 & 2: INTERESSADO, PROPRIETÁRIO, CÔNJUGES, PJ, DOCS, RENDA, CRÉDITO & WHATSAPP */}
              <SessaoPartesContrato
                contrato={contrato}
                onChangeContrato={setContrato}
              />

              {/* SESSÃO 3: IMÓVEL, FOTO DO IMÓVEL & CÁLCULO COMPOSTO DO ALUGUEL */}
              <SessaoImovelCalculo
                contrato={contrato}
                onChangeContrato={setContrato}
              />

              {/* CARD 1: TESTEMUNHAS OBRIGATÓRIAS (2) */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      Testemunhas Obrigatórias do Contrato (2)
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contrato.checklistAbertura.testemunhasCompletas}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistAbertura: { ...contrato.checklistAbertura, testemunhasCompletas: e.target.checked }
                      })}
                      className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Testemunhas Conferidas</span>
                  </label>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[0, 1].map((idx) => {
                    const test = contrato.testemunhas[idx];
                    const emailStatus = checarEmail(test?.email || '');
                    return (
                      <div key={idx} className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                          {idx + 1}ª Testemunha
                        </span>
                        <input
                          type="text"
                          placeholder={`Nome Completo da ${idx + 1}ª Testemunha`}
                          value={test?.nome || ''}
                          onChange={(e) => {
                            const t = [...contrato.testemunhas];
                            t[idx] = { ...t[idx], nome: e.target.value };
                            setContrato({ ...contrato, testemunhas: t });
                          }}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            maxLength={14}
                            placeholder="CPF da Testemunha"
                            value={test?.cpf || ''}
                            onChange={(e) => {
                              const t = [...contrato.testemunhas];
                              t[idx] = { ...t[idx], cpf: maskCpf(e.target.value) };
                              setContrato({ ...contrato, testemunhas: t });
                            }}
                            className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                          />
                          <div>
                            <input
                              type="email"
                              placeholder="E-mail da Testemunha"
                              value={test?.email || ''}
                              onChange={(e) => {
                                const t = [...contrato.testemunhas];
                                t[idx] = { ...t[idx], email: e.target.value };
                                setContrato({ ...contrato, testemunhas: t });
                              }}
                              className={`w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border text-slate-900 dark:text-white ${
                                emailStatus === 'invalido'
                                  ? 'border-rose-400 dark:border-rose-700'
                                  : emailStatus === 'valido'
                                    ? 'border-emerald-400 dark:border-emerald-700'
                                    : 'border-slate-200 dark:border-slate-700'
                              }`}
                            />
                            {emailStatus !== 'vazio' && (
                              <span className={`block text-[10px] mt-0.5 font-semibold ${emailStatus === 'valido' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                {emailStatus === 'valido' ? 'E-mail válido' : 'E-mail inválido'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* CARD 4: TODOS OS MORADORES QUE RESIDIRÃO NO IMÓVEL (COM CONTATO & CHECKLIST DE DOCUMENTO) */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        4. Relação de Todos os Moradores, Contato & Documentos
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Quem vai residir no imóvel, contato e conferência individual de documento (RG/CPF ou CNH).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMostrarAddMorador(!mostrarAddMorador)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Morador</span>
                  </button>
                </div>

                {/* Formulário rápido de adicionar morador */}
                {mostrarAddMorador && (
                  <div className="p-3 mb-3 bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-900/50 space-y-2.5 animate-fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Nome do Morador *"
                        value={novoMoradorNome}
                        onChange={(e) => setNovoMoradorNome(e.target.value)}
                        className="text-xs p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                      />
                      <select
                        value={novoMoradorVinculo}
                        onChange={(e) => setNovoMoradorVinculo(e.target.value)}
                        className="text-xs p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="Filho(a)">Filho(a)</option>
                        <option value="Cônjuge">Cônjuge</option>
                        <option value="Mãe/Pai">Mãe / Pai</option>
                        <option value="Parente">Outro Parente</option>
                        <option value="Outro">Outro</option>
                      </select>
                      <div>
                        <input
                          type="tel"
                          maxLength={15}
                          placeholder="Contato / Telefone"
                          value={novoMoradorTelefone}
                          onChange={(e) => setNovoMoradorTelefone(maskTelefone(e.target.value))}
                          className={`w-full text-xs p-2 rounded bg-slate-50 dark:bg-slate-950 border tabular-nums ${
                            checarTelefone(novoMoradorTelefone) === 'invalido'
                              ? 'border-rose-400 dark:border-rose-700'
                              : checarTelefone(novoMoradorTelefone) === 'valido'
                                ? 'border-emerald-400 dark:border-emerald-700'
                                : 'border-slate-200 dark:border-slate-700'
                          }`}
                        />
                        {checarTelefone(novoMoradorTelefone) !== 'vazio' && (
                          <span className={`block text-[10px] mt-0.5 font-semibold ${checarTelefone(novoMoradorTelefone) === 'valido' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                            {checarTelefone(novoMoradorTelefone) === 'valido' ? 'Telefone OK' : 'Incompleto'}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={14}
                        placeholder="CPF"
                        value={novoMoradorCpf}
                        onChange={(e) => setNovoMoradorCpf(maskCpf(e.target.value))}
                        className="text-xs p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums self-start"
                      />
                      <input
                        type="text"
                        maxLength={12}
                        placeholder="RG"
                        value={novoMoradorRg}
                        onChange={(e) => setNovoMoradorRg(maskRg(e.target.value))}
                        className="text-xs p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums self-start"
                      />
                      <div>
                        <input
                          type="email"
                          placeholder="Endereço de E-mail"
                          value={novoMoradorEmail}
                          onChange={(e) => setNovoMoradorEmail(e.target.value)}
                          className={`w-full text-xs p-2 rounded bg-slate-50 dark:bg-slate-950 border ${
                            checarEmail(novoMoradorEmail) === 'invalido'
                              ? 'border-rose-400 dark:border-rose-700'
                              : checarEmail(novoMoradorEmail) === 'valido'
                                ? 'border-emerald-400 dark:border-emerald-700'
                                : 'border-slate-200 dark:border-slate-700'
                          }`}
                        />
                        {checarEmail(novoMoradorEmail) !== 'vazio' && (
                          <span className={`block text-[10px] mt-0.5 font-semibold ${checarEmail(novoMoradorEmail) === 'valido' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {checarEmail(novoMoradorEmail) === 'valido' ? 'E-mail OK' : 'E-mail inválido'}
                          </span>
                        )}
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

                {/* Lista de moradores cadastrados */}
                <div className="space-y-2">
                  {contrato.moradores.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">Nenhum morador adicional cadastrado além do inquilino principal.</p>
                  ) : (
                    contrato.moradores.map((m) => (
                      <div key={m.id} className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${m.documentosAnexados ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                          <div>
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{m.nome}</span>
                            <span className="text-[11px] text-slate-500 ml-2">
                              ({m.vinculo}) • CPF: {m.cpf} • RG: {m.rg}
                              {m.telefone ? ` • Tel: ${m.telefone}` : ''}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className={`text-[11px] font-semibold px-2 py-0.5 rounded border flex items-center gap-1.5 cursor-pointer ${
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
                    ))
                  )}
                </div>
              </div>

              {/* CARD 5: SUB-CHECKLIST SABESP (ÁGUA) & CPFL (LUZ) */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Droplet className="w-5 h-5 text-sky-500" />
                    <Zap className="w-5 h-5 text-amber-500" />
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        5. Transferência de Titularidade: Água (Sabesp) & Luz (CPFL)
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Protocolo de concessionárias para evitar débitos residuais em nome do proprietário.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Sabesp / Água */}
                  <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                        <Droplet className="w-4 h-4" />
                        ÁGUA & ESGOTO (SABESP / SAE)
                      </span>
                      <label className="flex items-center gap-1 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.transferenciaAgua.concluido}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaAgua: {
                                ...contrato.checklistAbertura.transferenciaAgua,
                                concluido: e.target.checked
                              }
                            }
                          })}
                          className="rounded text-sky-600 w-4 h-4"
                        />
                        <span className={contrato.checklistAbertura.transferenciaAgua.concluido ? 'text-emerald-500' : 'text-slate-500'}>
                          {contrato.checklistAbertura.transferenciaAgua.concluido ? "Concluída" : "Pendente"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.transferenciaAgua.procuracaoAssinada}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaAgua: {
                                ...contrato.checklistAbertura.transferenciaAgua,
                                procuracaoAssinada: e.target.checked
                              }
                            }
                          })}
                          className="rounded text-sky-600"
                        />
                        <span>Procuração Assinada</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.transferenciaAgua.contaAntiga}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaAgua: {
                                ...contrato.checklistAbertura.transferenciaAgua,
                                contaAntiga: e.target.checked
                              }
                            }
                          })}
                          className="rounded text-sky-600"
                        />
                        <span>Conta Antiga Anexada</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Leitura do Hidrômetro:</span>
                        <input
                          type="text"
                          value={contrato.checklistAbertura.transferenciaAgua.leituraMedidor}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaAgua: {
                                ...contrato.checklistAbertura.transferenciaAgua,
                                leituraMedidor: e.target.value
                              }
                            }
                          })}
                          className="w-full p-1.5 text-xs rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Data Solicitação:</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="DD/MM/AAAA"
                          value={contrato.checklistAbertura.transferenciaAgua.dataSolicitacao}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaAgua: {
                                ...contrato.checklistAbertura.transferenciaAgua,
                                dataSolicitacao: maskData(e.target.value)
                              }
                            }
                          })}
                          className="w-full p-1.5 text-xs rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  {/* CPFL / Luz */}
                  <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                        <Zap className="w-4 h-4" />
                        ENERGIA ELÉTRICA (CPFL)
                      </span>
                      <label className="flex items-center gap-1 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.transferenciaLuz.concluido}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaLuz: {
                                ...contrato.checklistAbertura.transferenciaLuz,
                                concluido: e.target.checked
                              }
                            }
                          })}
                          className="rounded text-amber-600 w-4 h-4"
                        />
                        <span className={contrato.checklistAbertura.transferenciaLuz.concluido ? 'text-emerald-500' : 'text-amber-500'}>
                          {contrato.checklistAbertura.transferenciaLuz.concluido ? "Concluída" : "Pendente"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.transferenciaLuz.procuracaoAssinada}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaLuz: {
                                ...contrato.checklistAbertura.transferenciaLuz,
                                procuracaoAssinada: e.target.checked
                              }
                            }
                          })}
                          className="rounded text-amber-600"
                        />
                        <span>Procuração CPFL Assinada</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.transferenciaLuz.contratoAssinado}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaLuz: {
                                ...contrato.checklistAbertura.transferenciaLuz,
                                contratoAssinado: e.target.checked
                              }
                            }
                          })}
                          className="rounded text-amber-600"
                        />
                        <span>Contrato Assinado Entregue</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Leitura Relógio Luz:</span>
                        <input
                          type="text"
                          value={contrato.checklistAbertura.transferenciaLuz.leituraMedidor}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaLuz: {
                                ...contrato.checklistAbertura.transferenciaLuz,
                                leituraMedidor: e.target.value
                              }
                            }
                          })}
                          className="w-full p-1.5 text-xs rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Data Solicitação:</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="DD/MM/AAAA"
                          value={contrato.checklistAbertura.transferenciaLuz.dataSolicitacao}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: {
                              ...contrato.checklistAbertura,
                              transferenciaLuz: {
                                ...contrato.checklistAbertura.transferenciaLuz,
                                dataSolicitacao: maskData(e.target.value)
                              }
                            }
                          })}
                          className="w-full p-1.5 text-xs rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CARD 6: GARANTIA, SEGURO INCÊNDIO & NOTA PROMISSÓRIA */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      6. Garantia Locatícia, Seguro Incêndio & Nota Promissória
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  
                  {/* Garantia / Caução (somente tipos do Manoel, com múltipla escolha) */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Tipo(s) de Garantia</span>
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Permite mais de 1</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'caucao', label: 'Caução' },
                          { id: 'capitalizacao', label: 'Capitalização' },
                          { id: 'seguro_fianca', label: 'Seguro Fiança' },
                          { id: 'fiador', label: 'Fiador Tradicional' }
                        ] as const
                      ).map((op) => {
                        const listaAtual =
                          contrato.checklistAbertura.tiposGarantidor && contrato.checklistAbertura.tiposGarantidor.length > 0
                            ? contrato.checklistAbertura.tiposGarantidor
                            : [contrato.checklistAbertura.tipoGarantidor];
                        const ativo = listaAtual.includes(op.id);
                        return (
                          <button
                            key={op.id}
                            type="button"
                            onClick={() => {
                              let proxima = ativo
                                ? listaAtual.filter((item) => item !== op.id)
                                : [...listaAtual, op.id];
                              if (proxima.length === 0) {
                                showToast('Selecione pelo menos 1 tipo de garantia.', 'error');
                                return;
                              }
                              setContrato({
                                ...contrato,
                                checklistAbertura: {
                                  ...contrato.checklistAbertura,
                                  tipoGarantidor: proxima[0],
                                  tiposGarantidor: proxima
                                }
                              });
                            }}
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              ativo
                                ? 'bg-indigo-50 text-indigo-800 border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700'
                                : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-700'
                            }`}
                          >
                            <span>{op.label}</span>
                            {ativo && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={contrato.checklistAbertura.pagamentoBoletoGarantia}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistAbertura: { ...contrato.checklistAbertura, pagamentoBoletoGarantia: e.target.checked }
                        })}
                        className="rounded text-indigo-600 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">Caução / Boleto Pago (R$ {contrato.valores.caucaoValor || 0})</span>
                    </label>
                  </div>

                  {/* Seguro Incêndio */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Seguro Incêndio</span>
                      <Flame className="w-4 h-4 text-orange-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[11px]">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.seguroIncendioCotado}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: { ...contrato.checklistAbertura, seguroIncendioCotado: e.target.checked }
                          })}
                          className="rounded text-orange-600"
                        />
                        <span>Cotação Aprovada</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contrato.checklistAbertura.seguroIncendioApolice}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistAbertura: { ...contrato.checklistAbertura, seguroIncendioApolice: e.target.checked }
                          })}
                          className="rounded text-orange-600"
                        />
                        <span>Apólice Emitida</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      placeholder="Forma: ex: 4x de R$ 85,00"
                      value={contrato.checklistAbertura.seguroIncendioParcelas}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistAbertura: { ...contrato.checklistAbertura, seguroIncendioParcelas: e.target.value }
                      })}
                      className="w-full text-xs p-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  {/* Nota Promissória */}
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">Nota Promissória</span>
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistAbertura.notaPromissoriaPreenchida}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistAbertura: { ...contrato.checklistAbertura, notaPromissoriaPreenchida: e.target.checked }
                        })}
                        className="rounded text-rose-600 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">Promissória Preenchida</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistAbertura.notaPromissoriaAssinada}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistAbertura: { ...contrato.checklistAbertura, notaPromissoriaAssinada: e.target.checked }
                        })}
                        className="rounded text-rose-600 w-4 h-4"
                      />
                      <span className={contrato.checklistAbertura.notaPromissoriaAssinada ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                        {contrato.checklistAbertura.notaPromissoriaAssinada ? "Assinatura coletada" : "Assinatura pendente"}
                      </span>
                    </label>
                  </div>

                </div>
              </div>

              {/* CARD 7: VISTORIA DE ENTRADA, MINUTAS & LANÇAMENTO */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      7. Vistoria de Entrada, Minutas e Lançamento no Sistema
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <label className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contrato.checklistAbertura.vistoriaEntradaLaudoAssinado}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistAbertura: { ...contrato.checklistAbertura, vistoriaEntradaLaudoAssinado: e.target.checked }
                      })}
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <div>
                      <span className="font-bold block">Laudo de Entrada</span>
                      <span className="text-[10px] text-slate-500">Assinado com fotos</span>
                    </div>
                  </label>

                  <label className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contrato.checklistAbertura.assinaturaContratoLocacao}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistAbertura: { ...contrato.checklistAbertura, assinaturaContratoLocacao: e.target.checked }
                      })}
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <div>
                      <span className="font-bold block">Contrato Locação</span>
                      <span className="text-[10px] text-slate-500">Assinado por todos</span>
                    </div>
                  </label>

                  <label className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contrato.checklistAbertura.assinaturaContratoPrestacao}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistAbertura: { ...contrato.checklistAbertura, assinaturaContratoPrestacao: e.target.checked }
                      })}
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <div>
                      <span className="font-bold block">Prestação de Serviço</span>
                      <span className="text-[10px] text-slate-500">Imobiliária ↔ Proprietário</span>
                    </div>
                  </label>

                  <label className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contrato.checklistAbertura.lancadoNoPrograma}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistAbertura: { ...contrato.checklistAbertura, lancadoNoPrograma: e.target.checked }
                      })}
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <div>
                      <span className="font-bold block">Lançado no Programa</span>
                      <span className="text-[10px] text-slate-500">Boletos e repasses ativos</span>
                    </div>
                  </label>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* ABA 2: PROCESSO DE ENCERRAMENTO (13 ETAPAS MAPEADAS)       */}
          {/* ========================================================= */}
          {activeTab === 'encerramento' && (
            <div className="space-y-6">

              <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                <div className="text-xs">
                  <span className="font-bold text-rose-900 dark:text-rose-200 block">
                    Protocolo de Rescisão & Quitação de Saída (Regra de Ouro)
                  </span>
                  <span className="text-rose-700 dark:text-rose-300">
                    Nenhum contrato deve ser dado como encerrado ou caução devolvido antes da vistoria de saída e da quitação das faturas finais da Sabesp e CPFL.
                  </span>
                </div>
              </div>

              {/* CARD 1: COMUNICAÇÃO DE SAÍDA / QUEBRA */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Key className="w-5 h-5 text-rose-500" />
                  1. Comunicação de Saída & Quebra de Contrato
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-xs text-slate-500 block mb-1">Data Solicitada (Aviso):</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="DD/MM/AAAA"
                      value={contrato.checklistEncerramento.comunicacaoDataSolicitada}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistEncerramento: { ...contrato.checklistEncerramento, comunicacaoDataSolicitada: maskData(e.target.value) }
                      })}
                      className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block mb-1">Data Efetiva de Saída:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="DD/MM/AAAA"
                      value={contrato.checklistEncerramento.comunicacaoDataSaida}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistEncerramento: { ...contrato.checklistEncerramento, comunicacaoDataSaida: maskData(e.target.value) }
                      })}
                      className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block mb-1">Motivo da Saída:</span>
                    <input
                      type="text"
                      placeholder="Ex: Mudança de cidade, compra própria"
                      value={contrato.checklistEncerramento.comunicacaoMotivo}
                      onChange={(e) => setContrato({
                        ...contrato,
                        checklistEncerramento: { ...contrato.checklistEncerramento, comunicacaoMotivo: e.target.value }
                      })}
                      className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                </div>
              </div>

              {/* CARD 2: VISTORIA DE SAÍDA & ORÇAMENTO DE REPAROS */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Camera className="w-5 h-5 text-indigo-500" />
                  2. Vistoria de Saída & Orçamento de Reparos / Pintura
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.vistoriaSaidaRealizada}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, vistoriaSaidaRealizada: e.target.checked }
                        })}
                        className="rounded text-indigo-600 w-4 h-4"
                      />
                      <span>Vistoria de Saída Executada</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.vistoriaSaidaFotosDevolucao}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, vistoriaSaidaFotosDevolucao: e.target.checked }
                        })}
                        className="rounded text-indigo-600 w-4 h-4"
                      />
                      <span>Fotos de Devolução Anexadas</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.vistoriaSaidaComparadoEntrada}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, vistoriaSaidaComparadoEntrada: e.target.checked }
                        })}
                        className="rounded text-indigo-600 w-4 h-4"
                      />
                      <span>Comparativo com Laudo de Entrada Concluído</span>
                    </label>
                  </div>

                  {/* Orçamento de Reparos */}
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.orcamentoReparosNecessita}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, orcamentoReparosNecessita: e.target.checked }
                        })}
                        className="rounded text-indigo-600 w-4 h-4"
                      />
                      <span>Necessita Reparos / Pintura a Cargo do Inquilino</span>
                    </label>
                    {contrato.checklistEncerramento.orcamentoReparosNecessita && (
                      <div className="space-y-2 pt-1 animate-fade-in">
                        <input
                          type="text"
                          placeholder="Descrição dos reparos (ex: Pintura sala e fechadura)"
                          value={contrato.checklistEncerramento.orcamentoReparosDescricao}
                          onChange={(e) => setContrato({
                            ...contrato,
                            checklistEncerramento: { ...contrato.checklistEncerramento, orcamentoReparosDescricao: e.target.value }
                          })}
                          className="w-full p-1.5 text-xs rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Valor do Orçamento:</span>
                          <input
                            type="number"
                            placeholder="R$ 0,00"
                            value={contrato.checklistEncerramento.orcamentoReparosValor}
                            onChange={(e) => setContrato({
                              ...contrato,
                              checklistEncerramento: { ...contrato.checklistEncerramento, orcamentoReparosValor: Number(e.target.value) }
                            })}
                            className="w-28 p-1 text-xs text-right font-bold rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* CARD 3: BAIXA DE FATURAS FINAIS (ÁGUA E CPFL) */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Droplet className="w-5 h-5 text-sky-500" />
                  <Zap className="w-5 h-5 text-amber-500" />
                  3. Baixas de Contas de Consumo Finais
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <span className="font-bold text-sky-600 block">SABESP (Água)</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.baixaFaturaAguaQuitada}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: {
                            ...contrato.checklistEncerramento,
                            baixaFaturaAguaQuitada: e.target.checked,
                            baixaFaturaAguaConcluida: e.target.checked
                          }
                        })}
                        className="rounded text-sky-600 w-4 h-4"
                      />
                      <span>Fatura Final Quitada & Baixada</span>
                    </label>
                  </div>

                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <span className="font-bold text-amber-600 block">CPFL (Energia)</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.baixaFaturaCpflQuitada}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: {
                            ...contrato.checklistEncerramento,
                            baixaFaturaCpflQuitada: e.target.checked,
                            baixaFaturaCpflConcluida: e.target.checked
                          }
                        })}
                        className="rounded text-amber-600 w-4 h-4"
                      />
                      <span>Fatura Final Quitada & Baixada</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* CARD 4: REEMBOLSO DE CAUÇÃO & QUITAÇÃO DEFINITIVA */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-500" />
                  4. Prestação de Contas do Caução & Baixa no Sistema
                </h3>
                <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs text-center">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                      <span className="text-slate-500 block text-[10px]">Caução Inicial:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                        R$ {contrato.checklistEncerramento.reembolsoCaucaoValorInicial.toLocaleString('pt-BR')},00
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                      <span className="text-slate-500 block text-[10px]">(-) Reparos:</span>
                      <span className="font-bold text-red-500 text-sm">
                        R$ {contrato.checklistEncerramento.orcamentoReparosValor.toLocaleString('pt-BR')},00
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                      <span className="text-slate-500 block text-[10px]">Saldo a Devolver:</span>
                      <span className="font-bold text-emerald-500 text-sm">
                        R$ {Math.max(0, contrato.checklistEncerramento.reembolsoCaucaoValorInicial - contrato.checklistEncerramento.orcamentoReparosValor).toLocaleString('pt-BR')},00
                      </span>
                    </div>
                    <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center cursor-pointer">
                      <span className="text-[10px] text-slate-500 mb-1">Status Devolução:</span>
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.reembolsoCaucaoPago}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: {
                            ...contrato.checklistEncerramento,
                            reembolsoCaucaoPago: e.target.checked,
                            reembolsoCaucaoTermoAssinado: e.target.checked
                          }
                        })}
                        className="rounded text-emerald-600 w-4 h-4"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.baixaNotaPromissoria}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, baixaNotaPromissoria: e.target.checked }
                        })}
                        className="rounded text-emerald-600 w-4 h-4"
                      />
                      <span>Promissória Devolvida ao Inquilino</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.baixaSeguroIncendio}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, baixaSeguroIncendio: e.target.checked }
                        })}
                        className="rounded text-emerald-600 w-4 h-4"
                      />
                      <span>Baixa no Seguro Incêndio</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.checklistEncerramento.baixaNoPrograma}
                        onChange={(e) => setContrato({
                          ...contrato,
                          checklistEncerramento: { ...contrato.checklistEncerramento, baixaNoPrograma: e.target.checked }
                        })}
                        className="rounded text-emerald-600 w-4 h-4"
                      />
                      <span>Baixa Geral no Sistema Financeiro</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* CARD DE CONCLUSÃO DEFINITIVA DO ENCERRAMENTO */}
              <div className="p-5 bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                <div>
                  <h4 className="font-display font-bold text-sm text-[#B91C1C] dark:text-red-400 flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    {contrato.status === 'encerrado'
                      ? 'Contrato encerrado e quitado'
                      : 'Finalização do encerramento do contrato'}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#525866] dark:text-slate-300 mt-1">
                    {contrato.status === 'encerrado'
                      ? 'Este contrato já foi finalizado, vistoriado e arquivado no histórico da imobiliária.'
                      : progressoEncerramento.estaAptoParaEncerrar
                        ? 'Todas as 13 etapas de vistoria, rescisão, Sabesp, CPFL e chaves foram cumpridas.'
                        : `Ainda faltam ${progressoEncerramento.total - progressoEncerramento.concluidos} etapas obrigatórias do checklist para permitir o encerramento.`}
                  </p>
                </div>

                {contrato.status !== 'encerrado' && (
                  <button
                    type="button"
                    onClick={handleConcluirEncerramento}
                    disabled={!progressoEncerramento.estaAptoParaEncerrar}
                    className={`px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                      progressoEncerramento.estaAptoParaEncerrar
                        ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer'
                        : 'bg-[#EFECE6] dark:bg-[#1C212B] text-[#525866] dark:text-slate-500 cursor-not-allowed opacity-75'
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {progressoEncerramento.estaAptoParaEncerrar
                        ? 'Concluir encerramento definitivo'
                        : `Faltam ${progressoEncerramento.total - progressoEncerramento.concluidos} etapas`}
                    </span>
                  </button>
                )}
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* ABA 3: PASTA DIGITAL & ANEXOS                             */}
          {/* ========================================================= */}
          {activeTab === 'anexos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Pasta Digital do Contrato ({contrato.anexos.length} arquivos)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Espelho da pasta de documentos do cliente (Contratos, Docs Moradores, Sabesp, CPFL, Vistorias).
                  </p>
                </div>
                <label className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all">
                  <UploadCloud className="w-4 h-4" />
                  <span>Anexar Novo Arquivo</span>
                  <input type="file" onChange={handleSimularUpload} className="hidden" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {contrato.anexos.map((anx) => (
                  <div key={anx.id} className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">
                          {anx.nome}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {anx.tamanho} • Anexado em {anx.dataUpload}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        Anexado
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
