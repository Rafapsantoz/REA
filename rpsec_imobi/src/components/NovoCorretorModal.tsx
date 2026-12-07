import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  UserPlus,
  Pencil,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  Percent,
  FileText,
  Plus,
  MapPin,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Wallet
} from 'lucide-react';
import { CargoFuncao, Corretor, EnderecoColaborador, PerfilCargo } from '../types';
import {
  carregarCargosDoStorage,
  inferirPerfilCargo,
  PERFIL_CARGO_META
} from '../mockCorretores';
import { maskCep, maskCpf, maskData, maskRg, maskTelefone } from '../utils/masks';
import { useToast } from './Toast';

interface NovoCorretorModalProps {
  onClose: () => void;
  onAddCorretor: (novo: Corretor) => void;
  onUpdateCorretor?: (atualizado: Corretor) => void;
  colaboradorParaEditar?: Corretor | null;
  cargosDetalhados?: CargoFuncao[];
  onCadastrarNovoCargo?: (novoCargo: CargoFuncao) => void;
}

const temAlgumCampoEndereco = (end?: EnderecoColaborador): boolean => {
  if (!end) return false;
  return Boolean(
    end.cep?.trim() ||
    end.logradouro?.trim() ||
    end.numero?.trim() ||
    end.complemento?.trim() ||
    end.bairro?.trim() ||
    end.cidade?.trim() ||
    end.uf?.trim()
  );
};

export const NovoCorretorModal: React.FC<NovoCorretorModalProps> = ({
  onClose,
  onAddCorretor,
  onUpdateCorretor,
  colaboradorParaEditar = null,
  cargosDetalhados,
  onCadastrarNovoCargo
}) => {
  const { showToast } = useToast();
  const isEdicao = Boolean(colaboradorParaEditar);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const [listaCargos, setListaCargos] = useState<CargoFuncao[]>(() => {
    if (cargosDetalhados && cargosDetalhados.length > 0) return cargosDetalhados;
    return carregarCargosDoStorage();
  });

  // Dados padrão (todos opcionais exceto Nome e Cargo)
  const [cargo, setCargo] = useState<string>(
    colaboradorParaEditar?.cargo || listaCargos[1]?.nome || listaCargos[0]?.nome || 'Corretor de Imóveis'
  );
  const [status, setStatus] = useState<'ativo' | 'inativo'>(colaboradorParaEditar?.status || 'ativo');
  const [nome, setNome] = useState(colaboradorParaEditar?.nome || '');
  const [cpf, setCpf] = useState(colaboradorParaEditar?.cpf || '');
  const [rg, setRg] = useState(colaboradorParaEditar?.rg || '');
  const [dataNascimento, setDataNascimento] = useState(colaboradorParaEditar?.dataNascimento || '');
  const [dataAdmissao, setDataAdmissao] = useState(colaboradorParaEditar?.dataAdmissao || '');
  const [email, setEmail] = useState(colaboradorParaEditar?.email || '');
  const [telefone, setTelefone] = useState(colaboradorParaEditar?.telefone || '');

  // Endereço (100% opcional, retrátil)
  const [mostrarEndereco, setMostrarEndereco] = useState<boolean>(() =>
    temAlgumCampoEndereco(colaboradorParaEditar?.endereco)
  );
  const [cep, setCep] = useState(colaboradorParaEditar?.endereco?.cep || '');
  const [logradouro, setLogradouro] = useState(colaboradorParaEditar?.endereco?.logradouro || '');
  const [numero, setNumero] = useState(colaboradorParaEditar?.endereco?.numero || '');
  const [complemento, setComplemento] = useState(colaboradorParaEditar?.endereco?.complemento || '');
  const [bairro, setBairro] = useState(colaboradorParaEditar?.endereco?.bairro || '');
  const [cidade, setCidade] = useState(colaboradorParaEditar?.endereco?.cidade || '');
  const [uf, setUf] = useState(colaboradorParaEditar?.endereco?.uf || '');
  const [buscandoCep, setBuscandoCep] = useState(false);

  // Campos dinâmicos por perfil
  const [creci, setCreci] = useState(colaboradorParaEditar?.creci || '');
  const [comissaoADefinir, setComissaoADefinir] = useState<boolean>(
    colaboradorParaEditar ? (colaboradorParaEditar.comissaoADefinir ?? !colaboradorParaEditar.comissaoPadrao) : true
  );
  const [comissaoPadrao, setComissaoPadrao] = useState<number>(colaboradorParaEditar?.comissaoPadrao ?? 50);
  const [areaAtuacao, setAreaAtuacao] = useState(colaboradorParaEditar?.areaAtuacao || '');
  const [chavePix, setChavePix] = useState(colaboradorParaEditar?.chavePix || '');
  const [turnoHorario, setTurnoHorario] = useState(colaboradorParaEditar?.turnoHorario || '');

  const [informacoesAdicionais, setInformacoesAdicionais] = useState(
    colaboradorParaEditar?.informacoesAdicionais || colaboradorParaEditar?.bio || ''
  );

  // Cadastro rápido de cargo inline
  const [cadastrandoCargo, setCadastrandoCargo] = useState(false);
  const [novoCargoTexto, setNovoCargoTexto] = useState('');
  const [novoCargoPerfil, setNovoCargoPerfil] = useState<PerfilCargo>('geral');

  const perfilAtual: PerfilCargo = useMemo(() => {
    const encontrado = listaCargos.find(c => c.nome.toLowerCase() === cargo.toLowerCase());
    if (encontrado) return encontrado.perfil;
    if (colaboradorParaEditar?.perfilFuncao && colaboradorParaEditar.cargo === cargo) {
      return colaboradorParaEditar.perfilFuncao;
    }
    return inferirPerfilCargo(cargo);
  }, [cargo, listaCargos, colaboradorParaEditar]);

  const handleSalvarCargo = () => {
    const textoLimpo = novoCargoTexto.trim();
    if (!textoLimpo) {
      showToast('Digite o nome do novo cargo ou função.', 'error');
      return;
    }
    const jaExiste = listaCargos.find(c => c.nome.toLowerCase() === textoLimpo.toLowerCase());
    if (!jaExiste) {
      const novoObj: CargoFuncao = { nome: textoLimpo, perfil: novoCargoPerfil };
      const novaLista = [...listaCargos, novoObj];
      setListaCargos(novaLista);
      localStorage.setItem('rpsec_imobi_cargos', JSON.stringify(novaLista));
      onCadastrarNovoCargo?.(novoObj);
      setCargo(novoObj.nome);
      showToast(`Cargo "${novoObj.nome}" cadastrado e selecionado.`, 'success');
    } else {
      setCargo(jaExiste.nome);
      showToast(`Cargo "${jaExiste.nome}" selecionado.`, 'info');
    }
    setNovoCargoTexto('');
    setCadastrandoCargo(false);
  };

  const handleBuscarCep = async () => {
    const cepLimpo = cep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) {
      showToast('Informe um CEP com 8 dígitos para buscar.', 'error');
      return;
    }
    setBuscandoCep(true);
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await resp.json();
      if (data.erro) {
        showToast('CEP não encontrado. Preencha manualmente se desejar.', 'info');
      } else {
        if (data.logradouro) setLogradouro(data.logradouro);
        if (data.bairro) setBairro(data.bairro);
        if (data.localidade) setCidade(data.localidade);
        if (data.uf) setUf(data.uf);
        showToast('Endereço preenchido pelo CEP.', 'success');
      }
    } catch {
      showToast('Não foi possível consultar o CEP agora. Preencha manualmente se precisar.', 'info');
    } finally {
      setBuscandoCep(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!nome.trim()) {
      showToast('Informe o nome completo do colaborador.', 'error');
      return;
    }

    if (!cargo.trim()) {
      showToast('Selecione ou cadastre o cargo/função.', 'error');
      return;
    }

    const emailLimpo = email.trim().toLowerCase();
    if (emailLimpo && !emailLimpo.includes('@')) {
      showToast('Se informar um e-mail, digite um endereço válido (com @).', 'error');
      return;
    }

    const enderecoMontado: EnderecoColaborador = {
      cep: cep.trim() || undefined,
      logradouro: logradouro.trim() || undefined,
      numero: numero.trim() || undefined,
      complemento: complemento.trim() || undefined,
      bairro: bairro.trim() || undefined,
      cidade: cidade.trim() || undefined,
      uf: uf.trim().toUpperCase() || undefined
    };

    const obsLimpa = informacoesAdicionais.trim() || undefined;

    const payload: Corretor = {
      id: colaboradorParaEditar?.id || `eqp_${Date.now()}`,
      nome: nome.trim(),
      cargo: cargo.trim(),
      perfilFuncao: perfilAtual,
      status,
      cpf: cpf.trim() || undefined,
      rg: rg.trim() || undefined,
      dataNascimento: dataNascimento.trim() || undefined,
      dataAdmissao: dataAdmissao.trim() || undefined,
      email: emailLimpo || undefined,
      telefone: telefone.trim() || undefined,
      endereco: temAlgumCampoEndereco(enderecoMontado) ? enderecoMontado : undefined,
      creci: perfilAtual === 'corretor' ? (creci.trim().toUpperCase() || undefined) : undefined,
      comissaoADefinir: perfilAtual === 'corretor' ? comissaoADefinir : undefined,
      comissaoPadrao: perfilAtual === 'corretor' && !comissaoADefinir ? comissaoPadrao : undefined,
      areaAtuacao: (perfilAtual === 'comercial' || perfilAtual === 'financeiro' || perfilAtual === 'operacional')
        ? (areaAtuacao.trim() || undefined)
        : undefined,
      chavePix: perfilAtual === 'financeiro' ? (chavePix.trim() || undefined) : undefined,
      turnoHorario: (perfilAtual === 'comercial' || perfilAtual === 'operacional')
        ? (turnoHorario.trim() || undefined)
        : undefined,
      dataCadastro: colaboradorParaEditar?.dataCadastro || new Date().toLocaleDateString('pt-BR'),
      totalContratos: colaboradorParaEditar?.totalContratos ?? 0,
      totalImoveis: colaboradorParaEditar?.totalImoveis ?? 0,
      bio: obsLimpa,
      informacoesAdicionais: obsLimpa
    };

    if (isEdicao && onUpdateCorretor) {
      onUpdateCorretor(payload);
      showToast(`Cadastro de ${payload.nome} atualizado.`, 'success');
    } else {
      onAddCorretor(payload);
      showToast(`${payload.nome} adicionado(a) à equipe.`, 'success');
    }
    onClose();
  };

  const perfilMeta = PERFIL_CARGO_META[perfilAtual];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="colaborador-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0D1014]/75 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-scale-up"
      >
        {/* Cabeçalho */}
        <div className="p-5 sm:p-6 bg-[#F7F6F2] dark:bg-[#0D1014] border-b border-[#E2DFD7] dark:border-[#252B37] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
              {isEdicao ? <Pencil className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="colaborador-modal-title" className="font-display text-lg font-bold text-[#141619] dark:text-white">
                {isEdicao ? 'Editar colaborador' : 'Cadastrar colaborador'}
              </h2>
              <p className="text-xs sm:text-sm text-[#525866] dark:text-slate-400">
                Preencha nome e função; demais dados e endereço são opcionais.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white rounded-lg hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Bloco 1: Cargo / Função & Situação */}
          <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-start">
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                    <span>Cargo ou função *</span>
                  </label>
                  {!cadastrandoCargo && (
                    <button
                      type="button"
                      onClick={() => setCadastrandoCargo(true)}
                      className="text-xs font-semibold text-[#B91C1C] dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Novo cargo</span>
                    </button>
                  )}
                </div>

                {cadastrandoCargo ? (
                  <div className="space-y-2 p-3 rounded-lg bg-white dark:bg-[#151921] border border-[#B91C1C]/60">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Nome do cargo (ex.: Recepcionista, Financeiro...)"
                      value={novoCargoTexto}
                      onChange={(e) => {
                        setNovoCargoTexto(e.target.value);
                        setNovoCargoPerfil(inferirPerfilCargo(e.target.value));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSalvarCargo();
                        }
                      }}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none focus:border-[#B91C1C]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={novoCargoPerfil}
                        onChange={(e) => setNovoCargoPerfil(e.target.value as PerfilCargo)}
                        aria-label="Perfil do novo cargo"
                        className="flex-1 text-xs px-2.5 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-slate-200 outline-none"
                      >
                        <option value="corretor">Perfil: Corretor</option>
                        <option value="comercial">Perfil: Comercial</option>
                        <option value="financeiro">Perfil: Financeiro</option>
                        <option value="operacional">Perfil: Operacional</option>
                        <option value="geral">Perfil: Geral</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleSalvarCargo}
                        className="px-3 py-2 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCadastrandoCargo(false);
                          setNovoCargoTexto('');
                        }}
                        aria-label="Cancelar novo cargo"
                        className="p-2 border border-[#E2DFD7] dark:border-[#252B37] text-xs text-[#525866] dark:text-slate-400 rounded-lg hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <select
                    value={cargo}
                    onChange={(e) => {
                      if (e.target.value === '__novo__') {
                        setCadastrandoCargo(true);
                      } else {
                        setCargo(e.target.value);
                      }
                    }}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-slate-200 focus:border-[#B91C1C] outline-none transition-colors"
                  >
                    {listaCargos.map((c) => (
                      <option key={c.nome} value={c.nome}>
                        {c.nome} ({PERFIL_CARGO_META[c.perfil].label})
                      </option>
                    ))}
                    {!listaCargos.some(c => c.nome === cargo) && cargo && (
                      <option value={cargo}>{cargo}</option>
                    )}
                    <option value="__novo__">+ Cadastrar novo cargo...</option>
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                  Situação
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStatus('ativo')}
                    className={`flex-1 py-2.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      status === 'ativo'
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                        : 'bg-white dark:bg-[#151921] text-[#525866] dark:text-slate-400 border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  >
                    Ativo
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('inativo')}
                    className={`flex-1 py-2.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      status === 'inativo'
                        ? 'bg-[#141619] text-white dark:bg-slate-700 dark:text-white border-transparent'
                        : 'bg-white dark:bg-[#151921] text-[#525866] dark:text-slate-400 border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  >
                    Inativo
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`px-2 py-0.5 rounded border font-semibold ${perfilMeta.badgeClass}`}>
                {perfilMeta.label}
              </span>
              <span className="text-[#525866] dark:text-slate-400">
                {perfilMeta.descricao}
              </span>
            </div>
          </div>

          {/* Bloco 2: Cadastro Padrão (Identificação & Contato) */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#525866] dark:text-slate-400">
              Cadastro padrão
            </h3>

            <div>
              <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                Nome completo *
              </label>
              <input
                type="text"
                required
                placeholder="Ex.: Carlos Eduardo de Oliveira"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#525866] dark:text-slate-400" />
                  <span>CPF</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="000.000.000-00"
                  value={cpf}
                  onChange={(e) => setCpf(maskCpf(e.target.value))}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors tabular-nums"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                  RG
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="00.000.000-0"
                  value={rg}
                  onChange={(e) => setRg(maskRg(e.target.value))}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors tabular-nums"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                  Nascimento
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="DD/MM/AAAA"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(maskData(e.target.value))}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-1">
                <label className="text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Telefone / WhatsApp</span>
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  placeholder="(19) 99999-9999"
                  value={telefone}
                  onChange={(e) => setTelefone(maskTelefone(e.target.value))}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors tabular-nums"
                />
              </div>

              <div className="sm:col-span-1">
                <label className="text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400" />
                  <span>E-mail</span>
                </label>
                <input
                  type="email"
                  placeholder="colaborador@empresa.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors"
                />
              </div>

              <div className="sm:col-span-1">
                <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                  Data de admissão
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="DD/MM/AAAA"
                  value={dataAdmissao}
                  onChange={(e) => setDataAdmissao(maskData(e.target.value))}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none transition-colors tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Bloco 3: Endereço (Retrátil & Opcional) */}
          <div className="rounded-xl border border-[#E2DFD7] dark:border-[#252B37] overflow-hidden">
            <button
              type="button"
              onClick={() => setMostrarEndereco(prev => !prev)}
              className="w-full px-4 py-3 bg-[#F7F6F2] dark:bg-[#0D1014] flex items-center justify-between text-left cursor-pointer hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors"
            >
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                <span className="text-sm font-semibold text-[#141619] dark:text-slate-200">
                  Endereço residencial
                </span>
                <span className="text-xs text-[#525866] dark:text-slate-400">
                  (opcional)
                </span>
              </div>
              {mostrarEndereco ? (
                <ChevronUp className="w-4 h-4 text-[#525866] dark:text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#525866] dark:text-slate-400" />
              )}
            </button>

            {mostrarEndereco && (
              <div className="p-4 space-y-3.5 bg-white dark:bg-[#151921] border-t border-[#E2DFD7] dark:border-[#252B37]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      CEP
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={9}
                        placeholder="13730-000"
                        value={cep}
                        onChange={(e) => setCep(maskCep(e.target.value))}
                        className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleBuscarCep}
                        disabled={buscandoCep}
                        className="px-2.5 py-2 rounded-lg border border-[#E2DFD7] dark:border-[#252B37] text-xs font-semibold text-[#141619] dark:text-slate-200 hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {buscandoCep ? '...' : 'Buscar'}
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      Logradouro (Rua / Av.)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex.: Rua Coronel José Pereira"
                      value={logradouro}
                      onChange={(e) => setLogradouro(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      Número
                    </label>
                    <input
                      type="text"
                      placeholder="120"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      Complemento
                    </label>
                    <input
                      type="text"
                      placeholder="Casa / Apto"
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      Bairro
                    </label>
                    <input
                      type="text"
                      placeholder="Centro"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      Cidade
                    </label>
                    <input
                      type="text"
                      placeholder="Mococa"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#525866] dark:text-slate-400 mb-1">
                      UF
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      placeholder="SP"
                      value={uf}
                      onChange={(e) => setUf(e.target.value.toUpperCase())}
                      className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none uppercase"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bloco 4: Campos Específicos da Função */}
          {perfilAtual === 'corretor' && (
            <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] dark:text-red-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Dados específicos de corretagem</span>
                </h3>
                <span className="text-xs text-[#525866] dark:text-slate-400">
                  Campos opcionais
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Registro CRECI (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: 278536-F (ou vazio p/ estagiário)"
                    value={creci}
                    onChange={(e) => setCreci(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white font-semibold uppercase focus:border-[#B91C1C] outline-none transition-colors tabular-nums"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-1.5">
                    <Percent className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                    <span>Comissão de locação</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer bg-white dark:bg-[#151921] p-2.5 rounded-lg border border-[#E2DFD7] dark:border-[#252B37] hover:border-amber-500 transition-colors">
                    <input
                      type="checkbox"
                      checked={comissaoADefinir}
                      onChange={(e) => setComissaoADefinir(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-[#141619] dark:text-slate-200">
                      A definir (regra em aberto)
                    </span>
                  </label>

                  {!comissaoADefinir && (
                    <div className="pt-1">
                      <label className="block text-xs text-[#525866] dark:text-slate-400 mb-1">
                        Percentual padrão (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={comissaoPadrao}
                        onChange={(e) => setComissaoPadrao(Number(e.target.value))}
                        placeholder="Ex.: 50"
                        className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white outline-none font-semibold tabular-nums"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {perfilAtual === 'comercial' && (
            <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Dados da área comercial</span>
                </h3>
                <span className="text-xs text-[#525866] dark:text-slate-400">
                  Opcional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Frente / Carteira de atuação
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Captação, Leads, Atendimento comercial"
                    value={areaAtuacao}
                    onChange={(e) => setAreaAtuacao(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Turno / Disponibilidade
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Segunda a sábado, horário comercial"
                    value={turnoHorario}
                    onChange={(e) => setTurnoHorario(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {perfilAtual === 'financeiro' && (
            <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Dados da área financeira</span>
                </h3>
                <span className="text-xs text-[#525866] dark:text-slate-400">
                  Opcional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Atuação / Responsabilidade
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Repasses, boletos, contas a pagar"
                    value={areaAtuacao}
                    onChange={(e) => setAreaAtuacao(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Chave PIX / Referência
                  </label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={chavePix}
                    onChange={(e) => setChavePix(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {perfilAtual === 'operacional' && (
            <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Dados operacionais / administrativos</span>
                </h3>
                <span className="text-xs text-[#525866] dark:text-slate-400">
                  Opcional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Setor / Atuação
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Vistorias, Recepção, Atendimento"
                    value={areaAtuacao}
                    onChange={(e) => setAreaAtuacao(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
                    Turno / Horário
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Segunda a sexta, 08h às 18h"
                    value={turnoHorario}
                    onChange={(e) => setTurnoHorario(e.target.value)}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Bloco 5: Observações adicionais */}
          <div>
            <label className="block text-sm font-semibold text-[#141619] dark:text-slate-200 mb-1.5">
              Observações adicionais
            </label>
            <textarea
              rows={2}
              placeholder="Anotações internas, contato de emergência ou histórico do colaborador..."
              value={informacoesAdicionais}
              onChange={(e) => setInformacoesAdicionais(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none resize-none transition-colors"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-[#E2DFD7] dark:border-[#252B37]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-[#E2DFD7] dark:border-[#252B37] text-[#525866] dark:text-slate-300 text-sm font-semibold hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isEdicao ? 'Salvar alterações' : 'Salvar colaborador'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
