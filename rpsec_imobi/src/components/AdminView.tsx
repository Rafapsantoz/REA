import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Mail,
  Phone,
  Award,
  Search,
  Building2,
  Copy,
  Trash2,
  ExternalLink,
  Percent,
  Plus,
  Pencil,
  CheckCircle2,
  X,
  MapPin,
  Wallet,
  Briefcase,
  Globe
} from 'lucide-react';
import { CargoFuncao, Corretor, ContratoLocacaoCompleto, DadosImobiliaria, DebitoCatalogoItem, PerfilCargo } from '../types';
import {
  carregarCargosDoStorage,
  inferirPerfilCargo,
  obterPerfilDoMembro,
  PERFIL_CARGO_META
} from '../mockCorretores';
import { NovoCorretorModal } from './NovoCorretorModal';
import { ConfirmModal } from './ConfirmModal';
import { maskTelefone, checarEmail, checarTelefone } from '../utils/masks';
import { useToast } from './Toast';

interface AdminViewProps {
  corretores: Corretor[];
  contratos: ContratoLocacaoCompleto[];
  dadosEmpresa: DadosImobiliaria;
  cargosExternos?: CargoFuncao[];
  onAddCargo?: (cargo: CargoFuncao) => void;
  onUpdateCargoPerfil?: (nomeCargo: string, perfil: PerfilCargo) => void;
  onRemoveCargo?: (nomeCargo: string) => void;
  onUpdateDadosEmpresa: (novosDados: DadosImobiliaria) => void;
  onAddCorretor: (novo: Corretor) => void;
  onUpdateCorretor: (corretorAtualizado: Corretor) => void;
  onDeleteCorretor: (id: string) => void;
  debitosCatalogo?: DebitoCatalogoItem[];
  onAddDebitoCatalogo?: (descricao: string) => void;
  onUpdateDebitoCatalogo?: (item: DebitoCatalogoItem) => void;
  onDeleteDebitoCatalogo?: (id: string) => void;
}

const SUGESTOES_CARGOS: CargoFuncao[] = [
  { nome: 'Auxiliar Financeiro', perfil: 'financeiro' },
  { nome: 'Vistoriador de Imóveis', perfil: 'operacional' },
  { nome: 'Recepção e Atendimento', perfil: 'operacional' },
  { nome: 'Estágio de Corretagem', perfil: 'corretor' },
  { nome: 'Captação de Imóveis', perfil: 'comercial' },
  { nome: 'Gerente de Contratos', perfil: 'corretor' }
];

export const AdminView: React.FC<AdminViewProps> = ({
  corretores,
  contratos,
  dadosEmpresa,
  cargosExternos,
  onAddCargo,
  onUpdateCargoPerfil,
  onRemoveCargo,
  onUpdateDadosEmpresa,
  onAddCorretor,
  onUpdateCorretor,
  onDeleteCorretor,
  debitosCatalogo = [],
  onAddDebitoCatalogo,
  onUpdateDebitoCatalogo,
  onDeleteDebitoCatalogo
}) => {
  const { showToast } = useToast();

  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'ativo' | 'inativo'>('todos');
  const [filtroPerfil, setFiltroPerfil] = useState<'todos' | PerfilCargo>('todos');
  const [subAba, setSubAba] = useState<'corretores' | 'cargos' | 'debitos' | 'empresa'>('corretores');
  const [novaDescricaoDebito, setNovaDescricaoDebito] = useState('');
  const [debitoEditandoId, setDebitoEditandoId] = useState<string | null>(null);
  const [debitoEditandoTexto, setDebitoEditandoTexto] = useState('');

  // Modais contextuais
  const [modalColaboradorAberto, setModalColaboradorAberto] = useState(false);
  const [colaboradorEmEdicao, setColaboradorEmEdicao] = useState<Corretor | null>(null);
  const [modalNovoCargoAberto, setModalNovoCargoAberto] = useState(false);
  const [novoCargoInput, setNovoCargoInput] = useState('');
  const [novoCargoPerfil, setNovoCargoPerfil] = useState<PerfilCargo>('geral');

  // Edição dos Dados da Imobiliária
  const [editandoEmpresa, setEditandoEmpresa] = useState(false);
  const [formEmpresa, setFormEmpresa] = useState<DadosImobiliaria>(dadosEmpresa);

  useEffect(() => {
    setFormEmpresa(dadosEmpresa);
  }, [dadosEmpresa]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalNovoCargoAberto) {
        setModalNovoCargoAberto(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [modalNovoCargoAberto]);

  const [modalConfirmacao, setModalConfirmacao] = useState<{
    aberto: boolean;
    titulo: string;
    mensagem: string;
    nomeItem?: string;
    confirmText?: string;
    onConfirmar: () => void;
  }>({
    aberto: false,
    titulo: '',
    mensagem: '',
    confirmText: 'Excluir',
    onConfirmar: () => {}
  });

  const [cargosLocais, setCargosLocais] = useState<CargoFuncao[]>(() => carregarCargosDoStorage());
  const cargos = cargosExternos && cargosExternos.length > 0 ? cargosExternos : cargosLocais;

  const salvarCargos = (lista: CargoFuncao[]) => {
    setCargosLocais(lista);
    localStorage.setItem('rpsec_imobi_cargos', JSON.stringify(lista));
  };

  const handleTrocarAba = (aba: 'corretores' | 'cargos' | 'debitos' | 'empresa') => {
    setSubAba(aba);
    if (aba !== 'empresa' && editandoEmpresa) {
      setFormEmpresa(dadosEmpresa);
      setEditandoEmpresa(false);
    }
  };

  const handleCadastrarCargo = (cargoCustomizado?: CargoFuncao) => {
    const nomeLimpo = (cargoCustomizado ? cargoCustomizado.nome : novoCargoInput).trim();
    const perfilEscolhido = cargoCustomizado ? cargoCustomizado.perfil : novoCargoPerfil;

    if (!nomeLimpo) {
      showToast('Digite o nome do cargo para cadastrar.', 'error');
      return;
    }
    if (cargos.some(c => c.nome.toLowerCase() === nomeLimpo.toLowerCase())) {
      showToast(`O cargo "${nomeLimpo}" já está cadastrado.`, 'error');
      return;
    }
    const novoCargo = { nome: nomeLimpo, perfil: perfilEscolhido };
    const novos = [...cargos, novoCargo];
    salvarCargos(novos);
    onAddCargo?.(novoCargo);
    setNovoCargoInput('');
    setNovoCargoPerfil('geral');
    setModalNovoCargoAberto(false);
    showToast(`Cargo "${nomeLimpo}" cadastrado.`, 'success');
  };

  const handleAlterarPerfilCargo = (nomeCargo: string, novoPerfil: PerfilCargo) => {
    const novos = cargos.map(c => c.nome === nomeCargo ? { ...c, perfil: novoPerfil } : c);
    salvarCargos(novos);
    onUpdateCargoPerfil?.(nomeCargo, novoPerfil);
    showToast(`Perfil do cargo "${nomeCargo}" atualizado para ${PERFIL_CARGO_META[novoPerfil].label}.`, 'info');
  };

  const handleRemoverCargo = (cargoParaRemover: string) => {
    if (cargos.length <= 1) {
      showToast('Mantenha pelo menos um cargo cadastrado.', 'error');
      return;
    }
    const vinculados = corretores.filter(c => c.cargo === cargoParaRemover);
    const avisoVinculo = vinculados.length > 0
      ? ` Atenção: existem ${vinculados.length} colaborador(es) vinculados a esta função (${vinculados.map(c => c.nome).join(', ')}).`
      : '';

    setModalConfirmacao({
      aberto: true,
      titulo: 'Excluir cargo',
      mensagem: `Deseja remover esta função da lista de cargos da imobiliária?${avisoVinculo}`,
      nomeItem: cargoParaRemover,
      confirmText: 'Excluir cargo',
      onConfirmar: () => {
        const novos = cargos.filter(c => c.nome !== cargoParaRemover);
        salvarCargos(novos);
        onRemoveCargo?.(cargoParaRemover);
        showToast(`Cargo "${cargoParaRemover}" removido.`, 'info');
      }
    });
  };

  const handleSalvarEmpresa = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!formEmpresa.nomeFantasia.trim()) {
      showToast('Informe o nome da imobiliária.', 'error');
      return;
    }
    if (!formEmpresa.creci.trim()) {
      showToast('Informe o registro CRECI.', 'error');
      return;
    }
    if (!formEmpresa.email.trim() || !formEmpresa.email.includes('@')) {
      showToast('Informe um e-mail institucional válido.', 'error');
      return;
    }
    if (!formEmpresa.telefone.trim()) {
      showToast('Informe o telefone ou WhatsApp de plantão.', 'error');
      return;
    }

    onUpdateDadosEmpresa({
      nomeFantasia: formEmpresa.nomeFantasia.trim(),
      creci: formEmpresa.creci.trim(),
      regiaoCreci: formEmpresa.regiaoCreci.trim() || '2ª Região / SP',
      email: formEmpresa.email.trim().toLowerCase(),
      telefone: formEmpresa.telefone.trim(),
      site: (formEmpresa.site || '').trim(),
      endereco: (formEmpresa.endereco || '').trim(),
      cidade: formEmpresa.cidade.trim() || 'Mococa / SP',
      observacaoSede: formEmpresa.observacaoSede.trim()
    });
    setEditandoEmpresa(false);
    showToast('Dados da imobiliária salvos.', 'success');
  };

  const totalEquipe = corretores.length;
  const membrosAtivos = corretores.filter(c => c.status === 'ativo').length;
  const membrosInativos = corretores.filter(c => c.status === 'inativo').length;
  const totalComEmail = corretores.filter(c => !!c.email && c.email.includes('@')).length;

  const membrosFiltrados = corretores.filter(membro => {
    if (filtroStatus !== 'todos' && membro.status !== filtroStatus) return false;
    const perfilMembro = obterPerfilDoMembro(membro, cargos);
    if (filtroPerfil !== 'todos' && perfilMembro !== filtroPerfil) return false;

    if (busca.trim()) {
      const q = busca.toLowerCase().trim();
      return (
        membro.nome.toLowerCase().includes(q) ||
        (membro.creci || '').toLowerCase().includes(q) ||
        (membro.email || '').toLowerCase().includes(q) ||
        (membro.telefone || '').toLowerCase().includes(q) ||
        (membro.cpf || '').toLowerCase().includes(q) ||
        membro.cargo.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleToggleStatus = (membro: Corretor) => {
    const novoStatus = membro.status === 'ativo' ? 'inativo' : 'ativo';
    onUpdateCorretor({ ...membro, status: novoStatus });
    showToast(`Status de ${membro.nome} alterado para ${novoStatus}.`, 'info');
  };

  const handleCopiarEmail = (email: string, nome: string) => {
    navigator.clipboard.writeText(email);
    showToast(`E-mail de ${nome} copiado.`, 'success');
  };

  const handleAbrirNovoColaborador = () => {
    setColaboradorEmEdicao(null);
    setModalColaboradorAberto(true);
  };

  const handleAbrirEditarColaborador = (membro: Corretor) => {
    setColaboradorEmEdicao(membro);
    setModalColaboradorAberto(true);
  };

  const handleExcluir = (id: string, nome: string) => {
    setModalConfirmacao({
      aberto: true,
      titulo: 'Excluir colaborador',
      mensagem: 'Deseja remover este colaborador da equipe? Contratos já vinculados permanecem no histórico.',
      nomeItem: nome,
      confirmText: 'Excluir colaborador',
      onConfirmar: () => {
        onDeleteCorretor(id);
        showToast(`${nome} saiu da equipe.`, 'info');
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho com Ação Primária Contextual por Aba */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-[#E2DFD7] dark:border-[#252B37]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619] dark:text-white tracking-tight">
            Administração da equipe
          </h1>
          <p className="text-sm text-[#525866] dark:text-slate-400 mt-1">
            Gestão de colaboradores, cargos por área e dados da imobiliária.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {subAba === 'corretores' && (
            <button
              type="button"
              onClick={handleAbrirNovoColaborador}
              className="px-4 py-2.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Novo colaborador</span>
            </button>
          )}

          {subAba === 'cargos' && (
            <button
              type="button"
              onClick={() => setModalNovoCargoAberto(true)}
              className="px-4 py-2.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo cargo</span>
            </button>
          )}

          {subAba === 'empresa' && !editandoEmpresa && (
            <button
              type="button"
              onClick={() => setEditandoEmpresa(true)}
              className="px-4 py-2.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Editar dados</span>
            </button>
          )}

          {subAba === 'empresa' && editandoEmpresa && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFormEmpresa(dadosEmpresa);
                  setEditandoEmpresa(false);
                }}
                className="px-4 py-2.5 rounded-lg border border-[#E2DFD7] dark:border-[#252B37] bg-white dark:bg-[#151921] text-sm font-semibold text-[#525866] dark:text-slate-300 hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleSalvarEmpresa()}
                className="px-4 py-2.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Salvar alterações</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Métricas Administrativas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] p-4 rounded-xl">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">
            Equipe cadastrada
          </span>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-2xl font-bold text-[#141619] dark:text-white">{totalEquipe}</span>
            <span className="text-xs text-[#525866] dark:text-slate-400">
              {totalEquipe === 1 ? 'membro' : 'membros'}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] p-4 rounded-xl">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">
            Colaboradores ativos
          </span>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400">{membrosAtivos}</span>
            <span className="text-xs text-[#525866] dark:text-slate-400">em operação</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] p-4 rounded-xl">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">
            E-mails informados
          </span>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-2xl font-bold text-[#141619] dark:text-white">{totalComEmail}/{totalEquipe}</span>
            <span className="text-xs text-[#525866] dark:text-slate-400">opcionais</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] p-4 rounded-xl">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">
            Contratos vinculados
          </span>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-2xl font-bold text-[#141619] dark:text-white">{contratos.length}</span>
            <span className="text-xs text-[#525866] dark:text-slate-400">em carteira</span>
          </div>
        </div>
      </div>

      {/* Sub-abas */}
      <div role="tablist" aria-label="Seções da administração" className="border-b border-[#E2DFD7] dark:border-[#252B37] flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          role="tab"
          aria-selected={subAba === 'corretores'}
          onClick={() => handleTrocarAba('corretores')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            subAba === 'corretores'
              ? 'border-[#B91C1C] text-[#141619] dark:text-white'
              : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Equipe</span>
          <span className="text-xs px-2 py-0.5 rounded bg-[#EFECE6] dark:bg-[#1C212B] text-[#141619] dark:text-slate-300 font-semibold tabular-nums">
            {corretores.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subAba === 'cargos'}
          onClick={() => handleTrocarAba('cargos')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            subAba === 'cargos'
              ? 'border-[#B91C1C] text-[#141619] dark:text-white'
              : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Cargos e funções</span>
          <span className="text-xs px-2 py-0.5 rounded bg-[#EFECE6] dark:bg-[#1C212B] text-[#141619] dark:text-slate-300 font-semibold tabular-nums">
            {cargos.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subAba === 'debitos'}
          onClick={() => handleTrocarAba('debitos')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            subAba === 'debitos'
              ? 'border-[#B91C1C] text-[#141619] dark:text-white'
              : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Cadastro de débitos</span>
          <span className="text-xs px-2 py-0.5 rounded bg-[#EFECE6] dark:bg-[#1C212B] text-[#141619] dark:text-slate-300 font-semibold tabular-nums">
            {debitosCatalogo.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subAba === 'empresa'}
          onClick={() => handleTrocarAba('empresa')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            subAba === 'empresa'
              ? 'border-[#B91C1C] text-[#141619] dark:text-white'
              : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Dados da imobiliária</span>
        </button>
      </div>

      {/* Sub-aba: Equipe (Corretores, Financeiro, Operacional, Geral) */}
      {subAba === 'corretores' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#151921] p-3.5 rounded-xl border border-[#E2DFD7] dark:border-[#252B37] space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#525866] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Buscar colaborador"
                  placeholder="Buscar por nome, cargo, CRECI ou e-mail..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full text-sm pl-10 pr-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none focus:border-[#B91C1C] transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFiltroStatus('todos')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                    filtroStatus === 'todos'
                      ? 'bg-[#141619] dark:bg-white text-white dark:text-[#141619] border-transparent'
                      : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-400 border-[#E2DFD7] dark:border-[#252B37]'
                  }`}
                >
                  Todos ({totalEquipe})
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroStatus('ativo')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                    filtroStatus === 'ativo'
                      ? 'bg-emerald-700 text-white border-transparent'
                      : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-emerald-800 dark:text-emerald-400 border-[#E2DFD7] dark:border-[#252B37]'
                  }`}
                >
                  Ativos ({membrosAtivos})
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroStatus('inativo')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                    filtroStatus === 'inativo'
                      ? 'bg-[#525866] text-white border-transparent'
                      : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-400 border-[#E2DFD7] dark:border-[#252B37]'
                  }`}
                >
                  Inativos ({membrosInativos})
                </button>
              </div>
            </div>

            {/* Filtro por perfil da função */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2DFD7] dark:border-[#252B37]">
              <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 mr-1">
                Perfil:
              </span>
              {([
                { id: 'todos', label: 'Todos perfis' },
                { id: 'corretor', label: 'Corretor' },
                { id: 'comercial', label: 'Comercial' },
                { id: 'financeiro', label: 'Financeiro' },
                { id: 'operacional', label: 'Operacional' },
                { id: 'geral', label: 'Geral' }
              ] as const).map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFiltroPerfil(item.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    filtroPerfil === item.id
                      ? 'bg-[#B91C1C] text-white'
                      : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white border border-[#E2DFD7] dark:border-[#252B37]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Grid de Colaboradores */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {membrosFiltrados.map(membro => {
              const perfilMembro = obterPerfilDoMembro(membro, cargos);
              const perfilMeta = PERFIL_CARGO_META[perfilMembro];
              const obsTexto = membro.informacoesAdicionais || membro.bio;

              return (
                <article
                  key={membro.id}
                  className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-lg bg-[#141619] dark:bg-[#1C212B] text-white font-display font-bold text-sm flex items-center justify-center border border-[#252B37] shrink-0">
                          {membro.nome.split(' ').map(n => n[0]).slice(0, 2).join('')}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-base text-[#141619] dark:text-white leading-tight truncate">
                            {membro.nome}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${perfilMeta.badgeClass}`}>
                              {perfilMeta.label}
                            </span>
                            {membro.creci && (
                              <span className="text-[11px] font-semibold text-[#B91C1C] dark:text-red-300 bg-red-50 dark:bg-red-950/50 px-2 py-0.5 rounded border border-red-200 dark:border-red-900/60 tabular-nums">
                                CRECI {membro.creci}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(membro)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer shrink-0 ${
                          membro.status === 'ativo'
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                            : 'bg-[#EFECE6] text-[#525866] dark:bg-[#1C212B] dark:text-slate-400 border-[#E2DFD7] dark:border-[#252B37]'
                        }`}
                        title="Alternar status do colaborador"
                      >
                        {membro.status === 'ativo' ? 'Ativo' : 'Inativo'}
                      </button>
                    </div>

                    <p className="text-sm font-medium text-[#525866] dark:text-slate-300 mt-3">
                      {membro.cargo}
                    </p>

                    {/* Contatos (exibidos quando preenchidos) */}
                    {(membro.email || membro.telefone) ? (
                      <div className="mt-3 space-y-2 p-3 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] text-xs">
                        {membro.email && (
                          <div className="flex items-center justify-between gap-2 text-[#141619] dark:text-slate-300">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <Mail className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400 shrink-0" />
                              <span className="truncate font-medium" title={membro.email}>
                                {membro.email}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopiarEmail(membro.email!, membro.nome)}
                              className="text-[#525866] hover:text-[#B91C1C] dark:text-slate-400 dark:hover:text-red-400 p-1 rounded transition-colors cursor-pointer shrink-0"
                              title="Copiar e-mail"
                              aria-label={`Copiar e-mail de ${membro.nome}`}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {membro.telefone && (
                          <div className="flex items-center justify-between gap-2 text-[#141619] dark:text-slate-300">
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                              <span className="font-medium tabular-nums">{membro.telefone}</span>
                            </div>
                            <a
                              href={`https://wa.me/55${membro.telefone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold flex items-center gap-1"
                            >
                              <span>WhatsApp</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 p-2.5 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-dashed border-[#E2DFD7] dark:border-[#252B37] text-xs text-[#525866] dark:text-slate-500">
                        Sem e-mail ou telefone informado — clique em Editar para completar.
                      </div>
                    )}

                    {/* Bloco Específico por Perfil */}
                    {perfilMembro === 'corretor' && (
                      <div className="mt-3 flex items-center justify-between p-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-xs">
                        <span className="font-semibold text-[#525866] dark:text-slate-400 flex items-center gap-1.5">
                          <Percent className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400" />
                          Comissão
                        </span>
                        {membro.comissaoADefinir || !membro.comissaoPadrao ? (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
                            A definir
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 tabular-nums">
                            {membro.comissaoPadrao}% da locação
                          </span>
                        )}
                      </div>
                    )}

                    {perfilMembro === 'comercial' && (membro.areaAtuacao || membro.turnoHorario) && (
                      <div className="mt-3 p-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-xs space-y-1">
                        {membro.areaAtuacao && (
                          <p className="flex items-center gap-1.5 text-[#141619] dark:text-slate-300">
                            <Briefcase className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400 shrink-0" />
                            <span className="truncate">{membro.areaAtuacao}</span>
                          </p>
                        )}
                        {membro.turnoHorario && (
                          <p className="text-[#525866] dark:text-slate-400 truncate">
                            Horário: <span className="font-medium text-[#141619] dark:text-slate-300">{membro.turnoHorario}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {perfilMembro === 'financeiro' && (membro.areaAtuacao || membro.chavePix) && (
                      <div className="mt-3 p-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-xs space-y-1">
                        {membro.areaAtuacao && (
                          <p className="flex items-center gap-1.5 text-[#141619] dark:text-slate-300">
                            <Wallet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">{membro.areaAtuacao}</span>
                          </p>
                        )}
                        {membro.chavePix && (
                          <p className="text-[#525866] dark:text-slate-400 truncate">
                            PIX: <span className="font-medium text-[#141619] dark:text-slate-300">{membro.chavePix}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {perfilMembro === 'operacional' && (membro.areaAtuacao || membro.turnoHorario) && (
                      <div className="mt-3 p-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-xs space-y-1">
                        {membro.areaAtuacao && (
                          <p className="flex items-center gap-1.5 text-[#141619] dark:text-slate-300">
                            <Briefcase className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                            <span className="truncate">{membro.areaAtuacao}</span>
                          </p>
                        )}
                        {membro.turnoHorario && (
                          <p className="text-[#525866] dark:text-slate-400 truncate">
                            Horário: <span className="font-medium text-[#141619] dark:text-slate-300">{membro.turnoHorario}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {obsTexto && (
                      <div className="mt-2.5 p-2.5 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] text-xs">
                        <span className="font-semibold text-[#525866] dark:text-slate-400 block mb-0.5">
                          Observações
                        </span>
                        <p className="text-[#141619] dark:text-slate-300 leading-relaxed line-clamp-2">
                          {obsTexto}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Rodapé com Ações de Editar e Excluir */}
                  <div className="pt-3 border-t border-[#E2DFD7] dark:border-[#252B37] flex items-center justify-between text-xs">
                    <span className="text-[#525866] dark:text-slate-400 font-medium tabular-nums">
                      {perfilMembro === 'corretor'
                        ? `${membro.totalContratos || 0} contratos vinculados`
                        : `Admissão: ${membro.dataAdmissao || membro.dataCadastro}`}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleAbrirEditarColaborador(membro)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#141619] dark:text-slate-200 hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Editar colaborador"
                        aria-label={`Editar colaborador ${membro.nome}`}
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#525866] dark:text-slate-400" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExcluir(membro.id, membro.nome)}
                        className="text-[#525866] hover:text-[#B91C1C] dark:text-slate-400 dark:hover:text-red-400 p-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                        title="Excluir colaborador"
                        aria-label={`Excluir colaborador ${membro.nome}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {membrosFiltrados.length === 0 && (
            <div className="p-10 text-center bg-white dark:bg-[#151921] rounded-xl border border-[#E2DFD7] dark:border-[#252B37]">
              <Users className="w-10 h-10 text-[#525866]/50 dark:text-slate-600 mx-auto mb-2" />
              <p className="font-display text-base font-bold text-[#141619] dark:text-slate-200">
                Nenhum colaborador encontrado
              </p>
              <p className="text-sm text-[#525866] dark:text-slate-400 mt-1">
                Altere os filtros acima ou clique em "Novo colaborador" para cadastrar.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Sub-aba: Cargos e Funções */}
      {subAba === 'cargos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cargos.map((cargoObj) => {
            const membrosComEsseCargo = corretores.filter(c => c.cargo === cargoObj.nome);
            const totalVinculados = membrosComEsseCargo.length;
            const perfilMeta = PERFIL_CARGO_META[cargoObj.perfil];

            return (
              <div
                key={cargoObj.nome}
                className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-950/50 text-[#B91C1C] dark:text-red-400 border border-red-200 dark:border-red-900/60 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-base text-[#141619] dark:text-white leading-snug truncate">
                          {cargoObj.nome}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${perfilMeta.badgeClass}`}>
                            {perfilMeta.label}
                          </span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded tabular-nums ${
                            totalVinculados > 0
                              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-[#EFECE6] text-[#525866] dark:bg-[#1C212B] dark:text-slate-400'
                          }`}>
                            {totalVinculados === 0
                              ? 'Sem colaboradores'
                              : `${totalVinculados} ${totalVinculados === 1 ? 'colaborador' : 'colaboradores'}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {cargos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoverCargo(cargoObj.nome)}
                        title={`Remover cargo "${cargoObj.nome}"`}
                        aria-label={`Remover cargo ${cargoObj.nome}`}
                        className="text-[#525866] hover:text-[#B91C1C] dark:text-slate-400 dark:hover:text-red-400 p-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Seletor rápido de perfil do cargo */}
                  <div className="pt-2 border-t border-[#E2DFD7] dark:border-[#252B37] flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#525866] dark:text-slate-400">
                      Perfil do formulário:
                    </span>
                    <select
                      value={cargoObj.perfil}
                      aria-label={`Perfil do cargo ${cargoObj.nome}`}
                      onChange={(e) => handleAlterarPerfilCargo(cargoObj.nome, e.target.value as PerfilCargo)}
                      className="text-xs px-2 py-1 rounded-md bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-slate-200 outline-none focus:border-[#B91C1C] cursor-pointer"
                    >
                      <option value="corretor">Corretor</option>
                      <option value="comercial">Comercial</option>
                      <option value="financeiro">Financeiro</option>
                      <option value="operacional">Operacional</option>
                      <option value="geral">Geral</option>
                    </select>
                  </div>

                  {totalVinculados > 0 && (
                    <div className="pt-2 border-t border-[#E2DFD7] dark:border-[#252B37]">
                      <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block mb-1.5">
                        Profissionais vinculados
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {membrosComEsseCargo.map(c => (
                          <span
                            key={c.id}
                            className="text-xs px-2 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#0D1014] text-[#141619] dark:text-slate-300 border border-[#E2DFD7] dark:border-[#252B37] font-medium"
                          >
                            {c.nome}
                            {c.creci && (
                              <span className="text-[#525866] dark:text-slate-400 tabular-nums ml-1">({c.creci})</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-aba: Dados da Imobiliária */}
      {subAba === 'empresa' && (
        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-6">
          {!editandoEmpresa ? (
            <div className="space-y-6">
              <div className="flex items-center gap-3.5 border-b border-[#E2DFD7] dark:border-[#252B37] pb-5">
                <div className="w-11 h-11 rounded-lg bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#141619] dark:text-white">
                    {dadosEmpresa.nomeFantasia}
                  </h2>
                  <p className="text-sm text-[#525866] dark:text-slate-400 tabular-nums">
                    CRECI nº {dadosEmpresa.creci} ({dadosEmpresa.regiaoCreci})
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] space-y-1.5 min-w-0">
                  <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">E-mail institucional</span>
                  <p className="font-semibold text-[#141619] dark:text-white flex items-start gap-2 text-xs sm:text-sm min-w-0">
                    <Mail className="w-4 h-4 text-[#B91C1C] dark:text-red-400 shrink-0 mt-0.5" />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">{dadosEmpresa.email}</span>
                  </p>
                </div>

                <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] space-y-1.5">
                  <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">Plantão e WhatsApp</span>
                  <p className="font-semibold text-[#141619] dark:text-white flex items-center gap-2 tabular-nums">
                    <Phone className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{dadosEmpresa.telefone}</span>
                  </p>
                </div>

                <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] space-y-1.5">
                  <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">Site oficial</span>
                  <p className="font-semibold text-[#141619] dark:text-white flex items-center gap-2 text-xs sm:text-sm min-w-0">
                    <Globe className="w-4 h-4 text-[#B91C1C] dark:text-red-400 shrink-0" />
                    {dadosEmpresa.site ? (
                      <a
                        href={dadosEmpresa.site.startsWith('http') ? dadosEmpresa.site : `https://${dadosEmpresa.site}`}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline truncate text-[#B91C1C] dark:text-red-400"
                      >
                        {dadosEmpresa.site}
                      </a>
                    ) : (
                      <span className="text-[#525866] dark:text-slate-500 font-normal">Não informado</span>
                    )}
                  </p>
                </div>

                <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">Endereço e sede operacional</span>
                  <p className="font-semibold text-[#141619] dark:text-white flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#B91C1C] dark:text-red-400 shrink-0 mt-0.5" />
                    <span>
                      {dadosEmpresa.endereco ? `${dadosEmpresa.endereco} • ` : ''}
                      {dadosEmpresa.cidade}
                      {dadosEmpresa.observacaoSede ? ` — ${dadosEmpresa.observacaoSede}` : ''}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSalvarEmpresa} className="space-y-5">
              <div className="border-b border-[#E2DFD7] dark:border-[#252B37] pb-4">
                <h2 className="font-display text-lg font-bold text-[#141619] dark:text-white">
                  Editar dados da imobiliária
                </h2>
                <p className="text-sm text-[#525866] dark:text-slate-400 mt-0.5">
                  As alterações são refletidas imediatamente na barra superior e no rodapé do sistema.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Nome da imobiliária *
                  </label>
                  <input
                    type="text"
                    required
                    value={formEmpresa.nomeFantasia}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, nomeFantasia: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                      Registro CRECI *
                    </label>
                    <input
                      type="text"
                      required
                      value={formEmpresa.creci}
                      onChange={(e) => setFormEmpresa({ ...formEmpresa, creci: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums focus:border-[#B91C1C] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                      UF do CRECI
                    </label>
                    <input
                      type="text"
                      value={formEmpresa.regiaoCreci}
                      onChange={(e) => setFormEmpresa({ ...formEmpresa, regiaoCreci: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center justify-between text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    <span>E-mail institucional *</span>
                    {checarEmail(formEmpresa.email) !== 'vazio' && (
                      <span className={`text-xs font-semibold ${checarEmail(formEmpresa.email) === 'valido' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                        {checarEmail(formEmpresa.email) === 'valido' ? 'OK' : 'E-mail inválido'}
                      </span>
                    )}
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmpresa.email}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, email: e.target.value })}
                    className={`w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none ${
                      checarEmail(formEmpresa.email) === 'invalido' ? 'border-amber-500' : 'border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  />
                </div>

                <div>
                  <label className="flex items-center justify-between text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    <span>Plantão e WhatsApp *</span>
                    {checarTelefone(formEmpresa.telefone) !== 'vazio' && (
                      <span className={`text-xs font-semibold ${checarTelefone(formEmpresa.telefone) === 'valido' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                        {checarTelefone(formEmpresa.telefone) === 'valido' ? 'OK' : 'Incompleto'}
                      </span>
                    )}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={15}
                    required
                    value={formEmpresa.telefone}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, telefone: maskTelefone(e.target.value) })}
                    className={`w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border text-[#141619] dark:text-white tabular-nums focus:border-[#B91C1C] outline-none ${
                      checarTelefone(formEmpresa.telefone) === 'invalido' ? 'border-amber-500' : 'border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Site da imobiliária
                  </label>
                  <input
                    type="text"
                    value={formEmpresa.site || ''}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, site: e.target.value })}
                    placeholder="https://imobiliariajeronimo.com.br"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Endereço completo
                  </label>
                  <input
                    type="text"
                    value={formEmpresa.endereco || ''}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, endereco: e.target.value })}
                    placeholder="Ex.: Rua Coronel José Pereira, 120 — Centro"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Cidade e estado
                  </label>
                  <input
                    type="text"
                    value={formEmpresa.cidade}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, cidade: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Complemento de atendimento
                  </label>
                  <input
                    type="text"
                    value={formEmpresa.observacaoSede}
                    onChange={(e) => setFormEmpresa({ ...formEmpresa, observacaoSede: e.target.value })}
                    placeholder="Ex.: Atendimento regional"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Modal de Cadastro / Edição de Colaborador */}
      {modalColaboradorAberto && (
        <NovoCorretorModal
          onClose={() => {
            setModalColaboradorAberto(false);
            setColaboradorEmEdicao(null);
          }}
          onAddCorretor={onAddCorretor}
          onUpdateCorretor={onUpdateCorretor}
          colaboradorParaEditar={colaboradorEmEdicao}
          cargosDetalhados={cargos}
          onCadastrarNovoCargo={(novoCargoObj) => {
            if (!cargos.some(c => c.nome.toLowerCase() === novoCargoObj.nome.toLowerCase())) {
              const novos = [...cargos, novoCargoObj];
              salvarCargos(novos);
            }
          }}
        />
      )}

      {/* Modal de Cadastro de Novo Cargo */}
      {modalNovoCargoAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="novo-cargo-title"
          onClick={() => setModalNovoCargoAberto(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D1014]/75 backdrop-blur-xs animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-6 shadow-2xl space-y-5 animate-scale-up"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="novo-cargo-title" className="font-display text-lg font-bold text-[#141619] dark:text-white">
                    Cadastrar cargo
                  </h2>
                  <p className="text-xs sm:text-sm text-[#525866] dark:text-slate-400">
                    Define quais campos aparecem ao cadastrar membros.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalNovoCargoAberto(false)}
                aria-label="Fechar janela"
                className="p-1.5 text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white rounded-lg hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCadastrarCargo();
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="novo-cargo-input" className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                  Nome da função *
                </label>
                <input
                  id="novo-cargo-input"
                  type="text"
                  autoFocus
                  required
                  placeholder="Ex.: Auxiliar Financeiro, Vistoriador, Corretor..."
                  value={novoCargoInput}
                  onChange={(e) => {
                    setNovoCargoInput(e.target.value);
                    setNovoCargoPerfil(inferirPerfilCargo(e.target.value));
                  }}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none focus:border-[#B91C1C] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="novo-cargo-perfil" className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                  Perfil do formulário
                </label>
                <select
                  id="novo-cargo-perfil"
                  value={novoCargoPerfil}
                  onChange={(e) => setNovoCargoPerfil(e.target.value as PerfilCargo)}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-slate-200 outline-none focus:border-[#B91C1C]"
                >
                  <option value="corretor">Corretor — CRECI, comissão e contratos</option>
                  <option value="comercial">Comercial — captação, leads e disponibilidade</option>
                  <option value="financeiro">Financeiro — atuação financeira e chave PIX</option>
                  <option value="operacional">Operacional — setor e horário</option>
                  <option value="geral">Geral — cadastro padrão</option>
                </select>
              </div>

              {SUGESTOES_CARGOS.some(s => !cargos.some(c => c.nome.toLowerCase() === s.nome.toLowerCase())) && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">
                    Sugestões rápidas
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGESTOES_CARGOS.map((sugestao) => {
                      const jaExiste = cargos.some(c => c.nome.toLowerCase() === sugestao.nome.toLowerCase());
                      if (jaExiste) return null;
                      return (
                        <button
                          key={sugestao.nome}
                          type="button"
                          onClick={() => handleCadastrarCargo(sugestao)}
                          className="text-xs px-2.5 py-1.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] hover:bg-red-50 dark:hover:bg-red-950/40 text-[#141619] dark:text-slate-300 hover:text-[#B91C1C] dark:hover:text-red-300 border border-[#E2DFD7] dark:border-[#252B37] hover:border-red-200 dark:hover:border-red-900/60 transition-colors cursor-pointer flex items-center gap-1 font-medium"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{sugestao.nome}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2DFD7] dark:border-[#252B37]">
                <button
                  type="button"
                  onClick={() => setModalNovoCargoAberto(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2DFD7] dark:border-[#252B37] text-sm font-semibold text-[#525866] dark:text-slate-300 hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Salvar cargo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {subAba === 'debitos' && (
        <div className="bg-white dark:bg-[#151921] p-5 rounded-xl border border-[#E2DFD7] dark:border-[#252B37] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#141619] dark:text-white">
                Cadastro de débitos e valores diversos
              </h3>
              <p className="text-xs text-[#525866] dark:text-slate-400">
                Descrições disponíveis como sugestão automática no cálculo de aluguel dos contratos (e cadastradas automaticamente ao lançar novos itens).
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const limpo = novaDescricaoDebito.trim();
              if (!limpo) return;
              if (debitosCatalogo.some(d => d.descricao.toLowerCase() === limpo.toLowerCase())) {
                showToast(`"${limpo}" já está cadastrado.`, 'info');
                return;
              }
              onAddDebitoCatalogo?.(limpo);
              setNovaDescricaoDebito('');
              showToast(`"${limpo}" cadastrado em débitos!`, 'success');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              placeholder="Ex.: Taxa de lixo, Água rateio, Fundo de reserva, Multa..."
              value={novaDescricaoDebito}
              onChange={(e) => setNovaDescricaoDebito(e.target.value)}
              className="flex-1 min-w-[220px] text-sm px-3.5 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none focus:border-[#B91C1C]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar débito</span>
            </button>
          </form>

          {debitosCatalogo.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#525866] dark:text-slate-400 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-xl border border-dashed border-[#E2DFD7] dark:border-[#252B37]">
              Nenhum débito cadastrado ainda. Cadastre acima ou adicione diretamente na aba de cálculo do contrato.
            </div>
          ) : (
            <div className="divide-y divide-[#E2DFD7] dark:divide-[#252B37] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl overflow-hidden">
              {debitosCatalogo.map((deb) => (
                <div
                  key={deb.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#151921]"
                >
                  {debitoEditandoId === deb.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={debitoEditandoTexto}
                        onChange={(e) => setDebitoEditandoTexto(e.target.value)}
                        className="flex-1 text-sm px-3 py-1.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (debitoEditandoTexto.trim()) {
                            onUpdateDebitoCatalogo?.({ id: deb.id, descricao: debitoEditandoTexto.trim() });
                            showToast('Descrição atualizada.', 'success');
                          }
                          setDebitoEditandoId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDebitoEditandoId(null)}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-[#525866] hover:text-[#141619] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-[#141619] dark:text-slate-200">
                        {deb.descricao}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDebitoEditandoId(deb.id);
                            setDebitoEditandoTexto(deb.descricao);
                          }}
                          className="p-1.5 rounded-lg text-[#525866] hover:text-[#141619] dark:hover:text-white hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] cursor-pointer"
                          title="Editar descrição"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDebitoCatalogo?.(deb.id);
                            showToast(`"${deb.descricao}" removido do catálogo.`, 'info');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#B91C1C] hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          title="Excluir descrição"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={modalConfirmacao.aberto}
        title={modalConfirmacao.titulo}
        message={modalConfirmacao.mensagem}
        itemName={modalConfirmacao.nomeItem}
        confirmText={modalConfirmacao.confirmText || 'Excluir'}
        onClose={() => setModalConfirmacao(prev => ({ ...prev, aberto: false }))}
        onConfirm={modalConfirmacao.onConfirmar}
      />
    </div>
  );
};
