import React, { useState, useMemo, useEffect } from 'react';
import { X, FileText, CheckCircle2, Building, Calculator, Users, Shield, Plus, Trash2, Heart, Mail, Check, MapPin } from 'lucide-react';
import { ContratoLocacaoCompleto, Imovel, Cliente, Corretor, TipoPessoa } from '../types';
import { INITIAL_CORRETORES, isMembroElegivelContrato } from '../mockCorretores';
import { maskCep, maskCpf, maskCnpj, maskTelefone, checarEmail, checarTelefone } from '../utils/masks';
import { buscarEnderecoPorCep } from '../utils/cep';
import { calcularComissaoCorretor, calcularComposicaoAluguel } from '../utils/comissoes';
import { HistoricoCpfAlert } from './contrato/HistoricoCpfAlert';
import { useToast } from './Toast';

interface PessoaJuridicaFormState {
  razaoSocial: string;
  cnpj: string;
  ie: string;
  im: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  telefone: string;
  email: string;
  site: string;
}

const EMPTY_PJ_FORM: PessoaJuridicaFormState = {
  razaoSocial: '',
  cnpj: '',
  ie: '',
  im: '',
  cep: '',
  endereco: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  telefone: '',
  email: '',
  site: ''
};

interface CamposPessoaJuridicaProps {
  dados: PessoaJuridicaFormState;
  onChange: (patch: Partial<PessoaJuridicaFormState>) => void;
  inputBgClass: string;
  entidadeLabel: string;
}

const CamposPessoaJuridica: React.FC<CamposPessoaJuridicaProps> = ({
  dados,
  onChange,
  inputBgClass,
  entidadeLabel
}) => {
  const statusTel = checarTelefone(dados.telefone);
  const statusEmail = checarEmail(dados.email);
  const baseClass = `w-full text-sm px-3 py-2 rounded-lg ${inputBgClass} border text-[#141619] dark:text-white`;

  const handleCepPj = async (cepValor: string) => {
    const masked = maskCep(cepValor);
    onChange({ cep: masked });
    const limpo = masked.replace(/\D/g, '');
    if (limpo.length === 8) {
      const end = await buscarEnderecoPorCep(limpo);
      if (end) {
        onChange({
          cep: masked,
          endereco: end.logradouro || dados.endereco,
          bairro: end.bairro || dados.bairro,
          cidade: end.cidade || dados.cidade
        });
      }
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-fade-in">
      <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">
            Razão social ({entidadeLabel}) *
          </label>
          <input
            type="text"
            required
            placeholder="Razão social da empresa *"
            value={dados.razaoSocial}
            onChange={(e) => onChange({ razaoSocial: e.target.value })}
            className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">CNPJ</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={18}
            placeholder="00.000.000/0000-00"
            value={dados.cnpj}
            onChange={(e) => onChange({ cnpj: maskCnpj(e.target.value) })}
            className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37] tabular-nums`}
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">
          IE (Inscrição Estadual)
        </label>
        <input
          type="text"
          placeholder="Ex: Isento ou número da IE"
          value={dados.ie}
          onChange={(e) => onChange({ ie: e.target.value })}
          className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37] tabular-nums`}
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">
          IM (Inscrição Municipal)
        </label>
        <input
          type="text"
          placeholder="Número da IM"
          value={dados.im}
          onChange={(e) => onChange({ im: e.target.value })}
          className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37] tabular-nums`}
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">CEP (preenche endereço)</label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={9}
          placeholder="00000-000"
          value={dados.cep}
          onChange={(e) => handleCepPj(e.target.value)}
          className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37] tabular-nums`}
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Endereço</label>
        <input
          type="text"
          placeholder="Rua, avenida, alameda..."
          value={dados.endereco}
          onChange={(e) => onChange({ endereco: e.target.value })}
          className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Nº</label>
          <input
            type="text"
            placeholder="Nº"
            value={dados.numero}
            onChange={(e) => onChange({ numero: e.target.value })}
            className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
          />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Complemento</label>
          <input
            type="text"
            placeholder="Sala, bloco, galpão..."
            value={dados.complemento}
            onChange={(e) => onChange({ complemento: e.target.value })}
            className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Bairro</label>
          <input
            type="text"
            placeholder="Bairro"
            value={dados.bairro}
            onChange={(e) => onChange({ bairro: e.target.value })}
            className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Cidade</label>
          <input
            type="text"
            placeholder="Cidade/UF"
            value={dados.cidade}
            onChange={(e) => onChange({ cidade: e.target.value })}
            className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Telefone</label>
        <input
          type="tel"
          inputMode="tel"
          maxLength={15}
          placeholder="(19) 99999-9999"
          value={dados.telefone}
          onChange={(e) => onChange({ telefone: maskTelefone(e.target.value) })}
          className={`${baseClass} tabular-nums ${
            statusTel === 'invalido' ? 'border-amber-500' : 'border-[#E2DFD7] dark:border-[#252B37]'
          }`}
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">E-mail *</label>
        <input
          type="email"
          required
          placeholder="contato@empresa.com.br"
          value={dados.email}
          onChange={(e) => onChange({ email: e.target.value })}
          className={`${baseClass} ${
            statusEmail === 'invalido' ? 'border-amber-500' : 'border-[#E2DFD7] dark:border-[#252B37]'
          }`}
        />
      </div>

      <div className="sm:col-span-2">
        <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Site</label>
        <input
          type="text"
          placeholder="https://www.empresa.com.br"
          value={dados.site}
          onChange={(e) => onChange({ site: e.target.value })}
          className={`${baseClass} border-[#E2DFD7] dark:border-[#252B37]`}
        />
      </div>
    </div>
  );
};

interface NovoContratoModalProps {
  onClose: () => void;
  onAddContrato: (novoContrato: ContratoLocacaoCompleto) => void;
  imoveis: Imovel[];
  clientes: Cliente[];
  corretores?: Corretor[];
  contratos?: ContratoLocacaoCompleto[];
}

export const NovoContratoModal: React.FC<NovoContratoModalProps> = ({
  onClose,
  onAddContrato,
  imoveis,
  clientes,
  corretores = [],
  contratos = []
}) => {
  const { showToast } = useToast();

  // Autoincremento inteligente do número de ordem do contrato
  const proximoNumeroSugerido = useMemo(() => {
    if (!contratos || contratos.length === 0) return '1';
    const numeros = contratos
      .map(c => parseInt(c.numeroOrdem.replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n) && n > 0);
    if (numeros.length === 0) return '1';
    const maxNum = Math.max(...numeros);
    return String(maxNum + 1);
  }, [contratos]);

  const [numeroOrdem, setNumeroOrdem] = useState(proximoNumeroSugerido);

  useEffect(() => {
    setNumeroOrdem(proximoNumeroSugerido);
  }, [proximoNumeroSugerido]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Lista consolidada de corretores elegíveis e ativos disponíveis
  const listaCorretores = useMemo(() => {
    const base = corretores.length > 0 ? corretores : INITIAL_CORRETORES;
    const elegiveis = base.filter(c => isMembroElegivelContrato(c));
    return elegiveis.length > 0 ? elegiveis : base;
  }, [corretores]);

  // Seleção múltipla de corretores responsáveis (opcional e desmarcada por padrão)
  const [corretoresSelecionados, setCorretoresSelecionados] = useState<string[]>([]);

  const toggleCorretor = (nome: string) => {
    setCorretoresSelecionados((prev) =>
      prev.includes(nome) ? prev.filter((n) => n !== nome) : [...prev, nome]
    );
  };
  const [imovelId] = useState<number>(imoveis[0]?.id || 0);
  const [imovelCep, setImovelCep] = useState('');
  const [buscandoCepImovel, setBuscandoCepImovel] = useState(false);
  const [imovelEndereco, setImovelEndereco] = useState('');
  const [imovelNumero, setImovelNumero] = useState('');
  const [imovelComplemento, setImovelComplemento] = useState('');
  const [imovelBairro, setImovelBairro] = useState('');
  const [imovelCidade, setImovelCidade] = useState('Mococa/SP');

  const handleCepImovelChange = async (valor: string) => {
    const masked = maskCep(valor);
    setImovelCep(masked);
    const limpo = masked.replace(/\D/g, '');
    if (limpo.length === 8) {
      setBuscandoCepImovel(true);
      const end = await buscarEnderecoPorCep(limpo);
      setBuscandoCepImovel(false);
      if (end) {
        if (end.logradouro) setImovelEndereco(end.logradouro);
        if (end.bairro) setImovelBairro(end.bairro);
        if (end.cidade) setImovelCidade(end.cidade);
        showToast('Endereço preenchido via CEP!', 'success');
      } else {
        showToast('CEP não encontrado. Preencha o endereço manualmente.', 'info');
      }
    }
  };

  // Locador
  const [locadorTipoPessoa, setLocadorTipoPessoa] = useState<TipoPessoa>('fisica');
  const [locadorNome, setLocadorNome] = useState('');
  const [locadorCpf, setLocadorCpf] = useState('');
  const [locadorTelefone, setLocadorTelefone] = useState('');
  const [locadorEmail, setLocadorEmail] = useState('');
  const [locadorPj, setLocadorPj] = useState<PessoaJuridicaFormState>(EMPTY_PJ_FORM);

  // Cônjuge do Locador (Flag e dados)
  const [temConjugeLocador, setTemConjugeLocador] = useState(false);
  const [conjugeNome, setConjugeNome] = useState('');
  const [conjugeCpf, setConjugeCpf] = useState('');
  const [conjugeTelefone, setConjugeTelefone] = useState('');
  const [conjugeEmail, setConjugeEmail] = useState('');
  const [conjugeRegimeBens, setConjugeRegimeBens] = useState('Comunhão Parcial de Bens');

  // Locatário Principal
  const [locatarioTipoPessoa, setLocatarioTipoPessoa] = useState<TipoPessoa>('fisica');
  const [locatarioNome, setLocatarioNome] = useState('');
  const [locatarioCpf, setLocatarioCpf] = useState('');
  const [locatarioTelefone, setLocatarioTelefone] = useState('');
  const [locatarioEmail, setLocatarioEmail] = useState('');
  const [locatarioPj, setLocatarioPj] = useState<PessoaJuridicaFormState>(EMPTY_PJ_FORM);
  const [locatarioRenda] = useState<number>(0);

  // Locatários Adicionais (Múltiplos Locatários)
  const [locatariosAdicionais, setLocatariosAdicionais] = useState<Array<{ id: string; nome: string; cpf: string; telefone: string; email?: string }>>([]);

  const handleAddLocatario = () => {
    setLocatariosAdicionais(prev => [
      ...prev,
      { id: `loc_${Date.now()}`, nome: '', cpf: '', telefone: '', email: '' }
    ]);
  };

  const handleRemoveLocatario = (id: string) => {
    setLocatariosAdicionais(prev => prev.filter(l => l.id !== id));
  };

  const handleUpdateLocatario = (id: string, field: string, value: string) => {
    setLocatariosAdicionais(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  // Valores para cálculo do aluguel & vigência
  const [aluguelValor, setAluguelValor] = useState<number>(0);
  const [valorCondominio, setValorCondominio] = useState<number>(0);
  const [valorIptu, setValorIptu] = useState<number>(0);
  const [valorDiversos, setValorDiversos] = useState<number>(0);
  const [valorDebito, setValorDebito] = useState<number>(0);
  const [tipoDebito, setTipoDebito] = useState<'acrescentar' | 'descontar'>('acrescentar');
  const [taxaBoletoTipo, setTaxaBoletoTipo] = useState<'porcentagem' | 'real'>('porcentagem');
  const [taxaBoletoPorcentagem, setTaxaBoletoPorcentagem] = useState<number>(0);
  const [taxaBoletoValorFixo, setTaxaBoletoValorFixo] = useState<number>(0);
  const [taxaPrimeiraLocacaoPorcentagem, setTaxaPrimeiraLocacaoPorcentagem] = useState<number>(0);
  const [taxaAdmPorcentagem, setTaxaAdmPorcentagem] = useState<number>(10);
  const [vencimentoDia, setVencimentoDia] = useState<number>(10);
  const [repasseDia, setRepasseDia] = useState<number>(15);

  const baseCorretoresCalculo = useMemo(
    () => (corretores.length > 0 ? corretores : INITIAL_CORRETORES),
    [corretores]
  );

  const resumoAluguel = useMemo(
    () =>
      calcularComposicaoAluguel({
        aluguel: aluguelValor,
        valorCondominio,
        valorIptu,
        valorDiversos,
        valorDebito,
        tipoDebito,
        taxaBoletoTipo,
        taxaBoletoPorcentagem,
        taxaBoletoValorFixo,
        taxaPrimeiraLocacaoPorcentagem,
        taxaAdmPorcentagem,
        vencimentoDia,
        repasseDia
      }),
    [
      aluguelValor,
      valorCondominio,
      valorIptu,
      valorDiversos,
      valorDebito,
      tipoDebito,
      taxaBoletoTipo,
      taxaBoletoPorcentagem,
      taxaBoletoValorFixo,
      taxaPrimeiraLocacaoPorcentagem,
      taxaAdmPorcentagem,
      vencimentoDia,
      repasseDia
    ]
  );

  const previsaoComissoes = useMemo(
    () =>
      corretoresSelecionados.map((nome) => ({
        nome,
        ...calcularComissaoCorretor(nome, resumoAluguel.baseCalculoComissao, baseCorretoresCalculo)
      })),
    [corretoresSelecionados, resumoAluguel.baseCalculoComissao, baseCorretoresCalculo]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const locadorNomeFinal = locadorTipoPessoa === 'juridica' ? locadorPj.razaoSocial : locadorNome;
    const locadorEmailFinal = locadorTipoPessoa === 'juridica' ? locadorPj.email : locadorEmail;
    const locadorTelefoneFinal = locadorTipoPessoa === 'juridica' ? locadorPj.telefone : locadorTelefone;

    const locatarioNomeFinal = locatarioTipoPessoa === 'juridica' ? locatarioPj.razaoSocial : locatarioNome;
    const locatarioEmailFinal = locatarioTipoPessoa === 'juridica' ? locatarioPj.email : locatarioEmail;
    const locatarioTelefoneFinal = locatarioTipoPessoa === 'juridica' ? locatarioPj.telefone : locatarioTelefone;

    if (!locadorNomeFinal.trim()) {
      showToast(
        locadorTipoPessoa === 'juridica'
          ? 'Informe a razão social da empresa proprietária.'
          : 'Informe o nome do proprietário.',
        'error'
      );
      return;
    }

    if (!locatarioNomeFinal.trim()) {
      showToast(
        locatarioTipoPessoa === 'juridica'
          ? 'Informe a razão social da empresa locatária.'
          : 'Informe o nome do locatário principal.',
        'error'
      );
      return;
    }

    if (checarEmail(locadorEmailFinal) !== 'valido') {
      showToast('Informe um e-mail válido para o proprietário.', 'error');
      return;
    }

    if (checarEmail(locatarioEmailFinal) !== 'valido') {
      showToast('Informe um e-mail válido para o locatário principal.', 'error');
      return;
    }

    if (locadorTipoPessoa === 'fisica' && temConjugeLocador && !conjugeNome.trim()) {
      showToast('Você marcou que o proprietário possui cônjuge. Informe o nome do cônjuge.', 'error');
      return;
    }

    if (aluguelValor <= 0) {
      showToast('Informe o valor base do aluguel (R$).', 'error');
      return;
    }

    const novoContrato: ContratoLocacaoCompleto = {
      id: `ctr-${Date.now()}`,
      numeroOrdem: numeroOrdem || `${Date.now()}`,
      imovelId: imovelId,
      imovelCep,
      imovelEndereco: imovelEndereco,
      imovelNumero: imovelNumero.trim() || undefined,
      imovelComplemento: imovelComplemento.trim() || undefined,
      imovelBairro: imovelBairro,
      imovelCidade: imovelCidade,
      corretorResponsavel: corretoresSelecionados[0] || '',
      corretoresResponsaveis: corretoresSelecionados,
      comissoesPagas: {},
      fotosImovel: [],
      status: 'pendente', // Sempre inicia como pendente até 100% da abertura
      processoAtivo: 'abertura',
      locador: {
        tipoPessoa: locadorTipoPessoa,
        nome: locadorNomeFinal,
        cpf: locadorTipoPessoa === 'fisica' ? locadorCpf : '',
        rg: "",
        profissao: "",
        estadoCivil: "Solteiro(a)",
        enderecoCorrespondencia: locadorTipoPessoa === 'juridica' ? locadorPj.endereco : "",
        bairro: "",
        cidade: "",
        cep: "",
        telefone: locadorTelefoneFinal,
        email: locadorEmailFinal,
        formaRecebimento: 'pix',
        dadosBancariosPix: `PIX: ${locadorTelefoneFinal}`,
        empresa: locadorTipoPessoa === 'juridica' ? {
          razaoSocial: locadorPj.razaoSocial,
          cnpj: locadorPj.cnpj,
          ie: locadorPj.ie,
          im: locadorPj.im,
          cep: locadorPj.cep,
          endereco: locadorPj.endereco,
          complemento: locadorPj.complemento,
          bairro: locadorPj.bairro,
          cidade: locadorPj.cidade,
          telefone: locadorPj.telefone,
          email: locadorPj.email,
          site: locadorPj.site,
          socios: []
        } : undefined,
        conjuge: locadorTipoPessoa === 'fisica' && temConjugeLocador ? {
          nome: conjugeNome,
          cpf: conjugeCpf,
          rg: "",
          profissao: "",
          mesmoEnderecoTitular: true,
          telefone: conjugeTelefone,
          email: conjugeEmail,
          regimeBens: conjugeRegimeBens
        } : undefined
      },
      locatario: {
        tipoPessoa: locatarioTipoPessoa,
        nome: locatarioNomeFinal,
        cpf: locatarioTipoPessoa === 'fisica' ? locatarioCpf : '',
        rg: "",
        profissao: "",
        rendaEstimada: locatarioRenda || aluguelValor * 3,
        estadoCivil: "solteiro",
        enderecoCorrespondencia: locatarioTipoPessoa === 'juridica' ? locatarioPj.endereco : "",
        bairro: "",
        cidade: "",
        cep: "",
        telefone: locatarioTelefoneFinal,
        email: locatarioEmailFinal,
        empresa: locatarioTipoPessoa === 'juridica' ? {
          razaoSocial: locatarioPj.razaoSocial,
          cnpj: locatarioPj.cnpj,
          ie: locatarioPj.ie,
          im: locatarioPj.im,
          cep: locatarioPj.cep,
          endereco: locatarioPj.endereco,
          complemento: locatarioPj.complemento,
          bairro: locatarioPj.bairro,
          cidade: locatarioPj.cidade,
          telefone: locatarioPj.telefone,
          email: locatarioPj.email,
          site: locatarioPj.site,
          socios: []
        } : undefined
      },
      locatariosAdicionais: locatariosAdicionais.filter(l => l.nome.trim() !== ''),
      testemunhas: [
        { nome: "", cpf: "", email: "", telefone: "" },
        { nome: "", cpf: "", email: "", telefone: "" }
      ],
      moradores: [],
      valores: {
        aluguel: aluguelValor,
        valorDiversos,
        valorCondominio,
        valorIptu,
        valorDebito,
        tipoDebito,
        taxaBoletoTipo,
        taxaBoletoPorcentagem,
        taxaBoletoValorFixo,
        taxaPrimeiraLocacaoPorcentagem,
        vencimentoDia: vencimentoDia,
        repasseDia: repasseDia,
        taxaAdmPorcentagem,
        caucaoValor: aluguelValor * 3
      },
      vigencia: {
        inicio: new Date().toLocaleDateString('pt-BR'),
        fim: new Date(Date.now() + 365*24*60*60*1000).toLocaleDateString('pt-BR'),
        meses: 12
      },
      checklistAbertura: {
        docLocador: true,
        docLocatario: false,
        estadoCivilTipo: 'solteiro',
        certidaoEstadoCivil: false,
        comprovanteEndereco: false,
        comprovacaoRendaTipo: 'holerite',
        comprovacaoRenda: false,
        analiseCreditoStatus: 'em_analise',
        analiseCreditoScore: 700,
        docMoradores: false,
        testemunhasCompletas: false,
        tipoGarantidor: 'caucao',
        tiposGarantidor: [],
        garantidoresDetalhes: {},
        obsGarantidor: '',
        analiseGarantidor: false,
        pagamentoBoletoGarantia: false,
        seguradoraNome: '',
        seguradoraApoliceNumero: '',
        seguroIncendioCotado: false,
        seguroIncendioApolice: false,
        seguroIncendioFormaPagamento: 'parcelado',
        seguroIncendioValor: 0,
        seguroIncendioParcelas: '',
        seguroIncendioObs: '',
        notaPromissoriaPreenchida: false,
        notaPromissoriaAssinada: false,
        notaPromissoriaValor: 0,
        notaPromissoriaQtdVencimento: '',
        notaPromissoriaObs: '',
        transferenciaAgua: {
          procuracaoPreenchida: false,
          elaboracaoProcuracao: false,
          procuracaoAssinada: false,
          assinaturaOutorgante: false,
          assinaturaOutorgado: false,
          docFotoInquilino: false,
          docFotoCorretor: false,
          contratoAssinado: false,
          contaAntiga: false,
          leituraMedidor: '',
          dataEncaminhamento: '',
          status: 'pendente',
          docImovelIptuMatricula: false,
          dataSolicitacao: '',
          dataFechamento: '',
          concluido: false,
          observacoes: ''
        },
        transferenciaLuz: {
          procuracaoPreenchida: false,
          elaboracaoProcuracao: false,
          procuracaoAssinada: false,
          assinaturaOutorgante: false,
          assinaturaOutorgado: false,
          docFotoInquilino: false,
          docFotoCorretor: false,
          contratoAssinado: false,
          contaAntiga: false,
          leituraMedidor: '',
          dataEncaminhamento: '',
          status: 'pendente',
          docImovelIptuMatricula: false,
          dataSolicitacao: '',
          dataFechamento: '',
          concluido: false,
          observacoes: ''
        },
        elaboracaoContratoLocacao: false,
        elaboracaoContratoPrestacao: false,
        vistoriaEntradaDataInicio: '',
        vistoriaEntradaDataFim: '',
        vistoriaEntradaLaudoAssinado: false,
        vistoriaEntradaFotosAnexadas: false,
        vistoriaEntradaObs: '',
        assinaturaContratoLocacao: false,
        assinaturaContratoLocador: false,
        assinaturaContratoLocatario: false,
        assinaturaContratoFiador: false,
        assinaturaContratoTestemunhas: false,
        assinaturaContratoPrestacao: false,
        assinaturaPrestadorContratado: false,
        assinaturaPrestadorContratante: false,
        assinaturaPrestadorTestemunhas: false,
        obsContratoPrestador: '',
        pastaArquivoCriada: false,
        lancadoNoPrograma: false,
        obsGerais: ''
      },
      checklistEncerramento: {
        comunicacaoFeita: false,
        reciboEntregaChavesAssinado: false,
        comunicacaoDataSolicitada: "",
        comunicacaoDataSaida: "",
        comunicacaoMotivo: "",
        comunicacaoObs: "",
        vistoriaSaidaRealizada: false,
        vistoriaSaidaData: "",
        vistoriaStatus: "pendente",
        vistoriaSaidaFotosDevolucao: false,
        vistoriaSaidaComparadoEntrada: false,
        vistoriaSaidaObs: "",
        orcamentoReparosNecessita: false,
        orcamentoReparosDescricao: "",
        orcamentoReparosValor: 0,
        orcamentoReparosAprovadoInquilino: false,
        reparosFeitos: false,
        baixaFaturaAguaLeituraFinal: "",
        baixaFaturaAguaQuitada: false,
        baixaFaturaAguaConcluida: false,
        baixaFaturaAguaDataSolicitacao: "",
        baixaFaturaAguaStatus: "pendente",
        baixaFaturaAguaObs: "",
        baixaFaturaCpflLeituraFinal: "",
        baixaFaturaCpflQuitada: false,
        baixaFaturaCpflConcluida: false,
        baixaFaturaCpflDataSolicitacao: "",
        baixaFaturaCpflStatus: "pendente",
        baixaFaturaCpflObs: "",
        boletimOcorrenciaHouve: false,
        boletimOcorrenciaNaoHouve: false,
        boletimOcorrenciaDataOk: false,
        boletimOcorrenciaStatusOk: false,
        boletimOcorrenciaObsOk: false,
        boletimOcorrenciaNumero: "",
        boletimOcorrenciaMotivo: "",
        boletimOcorrenciaData: "",
        boletimOcorrenciaStatus: "pendente",
        boletimOcorrenciaObs: "",
        baixaSeguroGarantidor: false,
        baixaSeguroDataContato: "",
        baixaSeguroStatus: "pendente",
        baixaSeguroObs: "",
        baixaSeguroIncendio: false,
        baixaSeguroIncendioDataContato: "",
        baixaSeguroIncendioStatus: "pendente",
        baixaSeguroIncendioObs: "",
        baixaNotaPromissoria: false,
        naoHouvePromissoria: false,
        notaPromissoriaDataBaixa: "",
        notaPromissoriaStatus: "em_aberto",
        notaPromissoriaObs: "",
        baixaNoPrograma: false,
        reembolsoCaucaoValorInicial: 0,
        reembolsoCaucaoDescontoReparos: 0,
        reembolsoCaucaoDescontoFaturas: 0,
        reembolsoCaucaoValorDevolvido: 0,
        reembolsoCaucaoPago: false,
        reembolsoCaucaoTermoAssinado: false,
        reembolsoData: "",
        reembolsoCaucaoObs: "",
        dataFinalLocacao: "",
        obsSaida: ""
      },
      pastasDigitais: [],
      anexos: []
    };

    onAddContrato(novoContrato);
    showToast(`Contrato Nº ${novoContrato.numeroOrdem} iniciado. Preencha o checklist de abertura!`, 'success');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="novo-contrato-title"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0D1014]/75 backdrop-blur-xs flex justify-center items-center p-2 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl w-full max-w-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-up"
      >
        {/* Cabeçalho */}
        <div className="p-5 sm:p-6 bg-[#F7F6F2] dark:bg-[#0D1014] border-b border-[#E2DFD7] dark:border-[#252B37] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 id="novo-contrato-title" className="font-display text-lg font-bold text-[#141619] dark:text-white">
                Iniciar contrato de locação
              </h2>
              <p className="text-xs sm:text-sm text-[#525866] dark:text-slate-400">
                O contrato inicia em abertura até que todos os itens obrigatórios do checklist sejam concluídos.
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
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200">Nº do contrato *</label>
                <span className="text-xs font-medium text-[#B91C1C] dark:text-red-400">
                  Automático
                </span>
              </div>
              <input
                type="text"
                required
                value={numeroOrdem}
                onChange={(e) => setNumeroOrdem(e.target.value)}
                placeholder={`Sugerido: ${proximoNumeroSugerido}`}
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] font-display font-bold text-[#B91C1C] dark:text-red-400 tabular-nums focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">Dia de vencimento *</label>
              <input
                type="number"
                min="1"
                max="31"
                value={vencimentoDia}
                onChange={(e) => setVencimentoDia(Number(e.target.value))}
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white font-semibold tabular-nums focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">Dia de repasse *</label>
              <input
                type="number"
                min="1"
                max="31"
                value={repasseDia}
                onChange={(e) => setRepasseDia(Number(e.target.value))}
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white font-semibold tabular-nums focus:border-[#B91C1C] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-2">
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-1 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span>CEP</span>
                {buscandoCepImovel && (
                  <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Buscando...</span>
                )}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={9}
                value={imovelCep}
                onChange={(e) => handleCepImovelChange(e.target.value)}
                placeholder="13730-000"
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">
                Endereço do imóvel
              </label>
              <input
                type="text"
                value={imovelEndereco}
                onChange={(e) => setImovelEndereco(e.target.value)}
                placeholder="Ex.: Rua Santos Dumont"
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">
                Nº
              </label>
              <input
                type="text"
                value={imovelNumero}
                onChange={(e) => setImovelNumero(e.target.value)}
                placeholder="410"
                className="w-full text-sm px-2.5 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">
                Complemento
              </label>
              <input
                type="text"
                value={imovelComplemento}
                onChange={(e) => setImovelComplemento(e.target.value)}
                placeholder="Apto, casa, sala..."
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">Bairro</label>
              <input
                type="text"
                value={imovelBairro}
                onChange={(e) => setImovelBairro(e.target.value)}
                placeholder="Centro"
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs sm:text-sm font-semibold text-[#141619] dark:text-slate-200 block mb-1.5">Cidade</label>
              <input
                type="text"
                value={imovelCidade}
                onChange={(e) => setImovelCidade(e.target.value)}
                placeholder="Mococa/SP"
                className="w-full text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white focus:border-[#B91C1C] outline-none"
              />
            </div>
          </div>

          {/* Dados do Locador */}
          <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-xl border border-[#E2DFD7] dark:border-[#252B37] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#141619] dark:text-white flex items-center gap-1.5">
                <Building className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                <span>Proprietário (locador)</span>
              </span>

              <div className="flex flex-wrap items-center">
                <div className="inline-flex rounded-lg bg-white dark:bg-[#151921] p-0.5 border border-[#E2DFD7] dark:border-[#252B37]">
                  <button
                    type="button"
                    onClick={() => setLocadorTipoPessoa('fisica')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      locadorTipoPessoa === 'fisica'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white'
                    }`}
                  >
                    Pessoa Física
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocadorTipoPessoa('juridica');
                      setTemConjugeLocador(false);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      locadorTipoPessoa === 'juridica'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white'
                    }`}
                  >
                    Pessoa Jurídica
                  </button>
                </div>

                <div
                  aria-hidden={locadorTipoPessoa !== 'fisica'}
                  className={`transition-all duration-300 ease-in-out overflow-hidden ${
                    locadorTipoPessoa === 'fisica'
                      ? 'max-w-[180px] opacity-100 scale-100 ml-2'
                      : 'max-w-0 opacity-0 scale-95 ml-0 pointer-events-none'
                  }`}
                >
                  <label className="whitespace-nowrap flex items-center gap-2 cursor-pointer bg-white dark:bg-[#151921] px-3 py-1.5 rounded-lg border border-[#E2DFD7] dark:border-[#252B37] hover:border-[#B91C1C] transition-colors">
                    <input
                      type="checkbox"
                      checked={temConjugeLocador}
                      onChange={(e) => setTemConjugeLocador(e.target.checked)}
                      tabIndex={locadorTipoPessoa === 'fisica' ? 0 : -1}
                      className="rounded text-[#B91C1C] focus:ring-[#B91C1C] w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400" />
                      Possui cônjuge
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {locadorTipoPessoa === 'juridica' ? (
              <CamposPessoaJuridica
                dados={locadorPj}
                onChange={(patch) => setLocadorPj(prev => ({ ...prev, ...patch }))}
                inputBgClass="bg-white dark:bg-[#151921]"
                entidadeLabel="proprietário"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">
                    Nome do proprietário *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nome completo"
                    value={locadorNome}
                    onChange={(e) => setLocadorNome(e.target.value)}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">CPF</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    value={locadorCpf}
                    onChange={(e) => setLocadorCpf(maskCpf(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#525866] dark:text-slate-400 block mb-1">Telefone</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={15}
                    placeholder="(19) 99781-2345"
                    value={locadorTelefone}
                    onChange={(e) => setLocadorTelefone(maskTelefone(e.target.value))}
                    className={`w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border text-[#141619] dark:text-white tabular-nums ${
                      checarTelefone(locadorTelefone) === 'invalido'
                        ? 'border-amber-500'
                        : 'border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#525866] dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400" />
                    <span>E-mail *</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="proprietario@email.com"
                    value={locadorEmail}
                    onChange={(e) => setLocadorEmail(e.target.value)}
                    className={`w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border text-[#141619] dark:text-white ${
                      checarEmail(locadorEmail) === 'invalido'
                        ? 'border-amber-500'
                        : 'border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  />
                </div>
              </div>
            )}

            <div
              className={`grid transition-all duration-300 ease-in-out ${
                locadorTipoPessoa === 'fisica' && temConjugeLocador
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none'
              }`}
            >
              <div className="overflow-hidden">
                <div className="p-3.5 bg-red-50/70 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900/50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#B91C1C] dark:text-red-300 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5" />
                      Dados do cônjuge (assinatura conjunta)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-[#525866] dark:text-slate-400 block mb-1">Nome do cônjuge *</label>
                      <input
                        type="text"
                        placeholder="Nome completo"
                        value={conjugeNome}
                        onChange={(e) => setConjugeNome(e.target.value)}
                        className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-red-200 dark:border-red-900/50 text-[#141619] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#525866] dark:text-slate-400 block mb-1">CPF</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={14}
                        placeholder="000.000.000-00"
                        value={conjugeCpf}
                        onChange={(e) => setConjugeCpf(maskCpf(e.target.value))}
                        className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-red-200 dark:border-red-900/50 text-[#141619] dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#525866] dark:text-slate-400 block mb-1">Telefone</label>
                      <input
                        type="tel"
                        inputMode="tel"
                        maxLength={15}
                        placeholder="(19) 99999-9999"
                        value={conjugeTelefone}
                        onChange={(e) => setConjugeTelefone(maskTelefone(e.target.value))}
                        className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-red-200 dark:border-red-900/50 text-[#141619] dark:text-white tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-[#525866] dark:text-slate-400 block mb-1">Regime de bens</label>
                      <select
                        value={conjugeRegimeBens}
                        onChange={(e) => setConjugeRegimeBens(e.target.value)}
                        className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-red-200 dark:border-red-900/50 text-[#141619] dark:text-slate-200"
                      >
                        <option value="Comunhão Parcial de Bens">Comunhão Parcial de Bens (Padrão)</option>
                        <option value="Comunhão Universal de Bens">Comunhão Universal de Bens</option>
                        <option value="Separação Total de Bens">Separação Total de Bens</option>
                        <option value="Participação Final nos Aquestos">Participação Final nos Aquestos</option>
                        <option value="União Estável">União Estável</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-[#525866] dark:text-slate-400 block mb-1">E-mail</label>
                      <input
                        type="email"
                        placeholder="conjuge@email.com"
                        value={conjugeEmail}
                        onChange={(e) => setConjugeEmail(e.target.value)}
                        className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-red-200 dark:border-red-900/50 text-[#141619] dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dados do Locatário */}
          <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-xl border border-[#E2DFD7] dark:border-[#252B37] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#141619] dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                <span>Locatários (inquilinos)</span>
              </span>

              <button
                type="button"
                onClick={handleAddLocatario}
                className="px-3 py-1.5 bg-white hover:bg-[#EFECE6] dark:bg-[#151921] dark:hover:bg-[#1C212B] text-[#141619] dark:text-slate-200 border border-[#E2DFD7] dark:border-[#252B37] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400" />
                <span>Adicionar co-locatário</span>
              </button>
            </div>

            <div className="p-3.5 bg-white dark:bg-[#151921] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#141619] dark:text-slate-200">
                  1º locatário (titular principal)
                </span>
                <div className="inline-flex rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] p-0.5 border border-[#E2DFD7] dark:border-[#252B37]">
                  <button
                    type="button"
                    onClick={() => setLocatarioTipoPessoa('fisica')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      locatarioTipoPessoa === 'fisica'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white'
                    }`}
                  >
                    Pessoa Física
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocatarioTipoPessoa('juridica')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      locatarioTipoPessoa === 'juridica'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#525866] dark:text-slate-400 hover:text-[#141619] dark:hover:text-white'
                    }`}
                  >
                    Pessoa Jurídica
                  </button>
                </div>
              </div>
              {locatarioTipoPessoa === 'juridica' ? (
                <CamposPessoaJuridica
                  dados={locatarioPj}
                  onChange={(patch) => setLocatarioPj(prev => ({ ...prev, ...patch }))}
                  inputBgClass="bg-[#F7F6F2] dark:bg-[#0D1014]"
                  entidadeLabel="locatário"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Nome completo *"
                    value={locatarioNome}
                    onChange={(e) => setLocatarioNome(e.target.value)}
                    className="text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white"
                  />
                  <input
                    type="email"
                    required
                    placeholder="E-mail *"
                    value={locatarioEmail}
                    onChange={(e) => setLocatarioEmail(e.target.value)}
                    className={`text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border text-[#141619] dark:text-white ${
                      checarEmail(locatarioEmail) === 'invalido'
                        ? 'border-amber-500'
                        : 'border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="CPF"
                    value={locatarioCpf}
                    onChange={(e) => setLocatarioCpf(maskCpf(e.target.value))}
                    className="text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={15}
                    placeholder="Telefone"
                    value={locatarioTelefone}
                    onChange={(e) => setLocatarioTelefone(maskTelefone(e.target.value))}
                    className={`text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border text-[#141619] dark:text-white tabular-nums ${
                      checarTelefone(locatarioTelefone) === 'invalido'
                        ? 'border-amber-500'
                        : 'border-[#E2DFD7] dark:border-[#252B37]'
                    }`}
                  />
                </div>
              )}
              {locatarioTipoPessoa === 'fisica' && (
                <HistoricoCpfAlert cpf={locatarioCpf} contratosLocais={contratos} />
              )}
            </div>

            {locatariosAdicionais.map((loc, idx) => (
              <div key={loc.id} className="p-3.5 bg-white dark:bg-[#151921] rounded-lg border border-[#E2DFD7] dark:border-[#252B37] space-y-2.5 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#141619] dark:text-slate-200">
                    {idx + 2}º locatário (co-inquilino)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveLocatario(loc.id)}
                    className="text-[#B91C1C] hover:underline text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Nome completo *"
                    value={loc.nome}
                    onChange={(e) => handleUpdateLocatario(loc.id, 'nome', e.target.value)}
                    className="text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white"
                  />
                  <input
                    type="email"
                    placeholder="E-mail"
                    value={loc.email || ''}
                    onChange={(e) => handleUpdateLocatario(loc.id, 'email', e.target.value)}
                    className="text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="CPF"
                    value={loc.cpf}
                    onChange={(e) => handleUpdateLocatario(loc.id, 'cpf', maskCpf(e.target.value))}
                    className="text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={15}
                    placeholder="Telefone"
                    value={loc.telefone}
                    onChange={(e) => handleUpdateLocatario(loc.id, 'telefone', maskTelefone(e.target.value))}
                    className="text-sm px-3 py-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <HistoricoCpfAlert cpf={loc.cpf} contratosLocais={contratos} />
              </div>
            ))}
          </div>

          {/* Dados para Cálculo do Aluguel & Comissão (opcional) */}
          <div className="space-y-3.5">
            <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-xl border border-[#E2DFD7] dark:border-[#252B37] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                  <span>Dados para cálculo do aluguel *</span>
                </span>
                <span className="text-xs text-[#525866] dark:text-slate-400">
                  Taxas (%) e comissão calculadas apenas sobre o aluguel base
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-stretch">
                <div className="flex flex-col justify-between gap-1">
                  <label className="min-h-[24px] flex items-center text-xs font-medium text-[#525866] dark:text-slate-300 whitespace-nowrap">
                    Aluguel base (R$) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="1200"
                    value={aluguelValor ? aluguelValor : ''}
                    onChange={(e) => setAluguelValor(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1">
                  <label className="min-h-[24px] flex items-center text-xs font-medium text-[#525866] dark:text-slate-400 whitespace-nowrap">
                    Condomínio (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0,00"
                    value={valorCondominio ? valorCondominio : ''}
                    onChange={(e) => setValorCondominio(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1">
                  <label className="min-h-[24px] flex items-center text-xs font-medium text-[#525866] dark:text-slate-400 whitespace-nowrap">
                    IPTU (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0,00"
                    value={valorIptu ? valorIptu : ''}
                    onChange={(e) => setValorIptu(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1">
                  <label className="min-h-[24px] flex items-center text-xs font-medium text-[#525866] dark:text-slate-400 whitespace-nowrap">
                    Diversos (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0,00"
                    value={valorDiversos ? valorDiversos : ''}
                    onChange={(e) => setValorDiversos(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1">
                  <div className="min-h-[24px] flex items-center justify-between gap-1 text-xs text-[#525866] dark:text-slate-400">
                    <span className="whitespace-nowrap">Débito (R$)</span>
                    <button
                      type="button"
                      onClick={() => setTipoDebito(prev => prev === 'acrescentar' ? 'descontar' : 'acrescentar')}
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] cursor-pointer whitespace-nowrap"
                    >
                      {tipoDebito === 'acrescentar' ? '+ Somar' : '- Abater'}
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0,00"
                    value={valorDebito ? valorDebito : ''}
                    onChange={(e) => setValorDebito(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
                <div className="flex flex-col justify-between gap-1">
                  <div className="min-h-[26px] flex items-center justify-between gap-2 text-xs text-[#525866] dark:text-slate-400">
                    <span className="whitespace-nowrap">Taxa boleto</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-semibold tabular-nums whitespace-nowrap">
                        = R$ {resumoAluguel.valorTaxaBoleto.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <div className="inline-flex rounded bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] p-0.5">
                        <button
                          type="button"
                          onClick={() => setTaxaBoletoTipo('porcentagem')}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${taxaBoletoTipo === 'porcentagem' ? 'bg-[#B91C1C] text-white' : ''}`}
                        >
                          %
                        </button>
                        <button
                          type="button"
                          onClick={() => setTaxaBoletoTipo('real')}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${taxaBoletoTipo === 'real' ? 'bg-[#B91C1C] text-white' : ''}`}
                        >
                          R$
                        </button>
                      </div>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={taxaBoletoTipo === 'porcentagem' ? 100 : undefined}
                    step="0.01"
                    placeholder="0"
                    value={
                      taxaBoletoTipo === 'real'
                        ? (taxaBoletoValorFixo ? taxaBoletoValorFixo : '')
                        : (taxaBoletoPorcentagem ? taxaBoletoPorcentagem : '')
                    }
                    onChange={(e) => {
                      const val = e.target.value === '' ? 0 : Number(e.target.value);
                      if (taxaBoletoTipo === 'real') setTaxaBoletoValorFixo(val);
                      else setTaxaBoletoPorcentagem(val);
                    }}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1">
                  <div className="min-h-[26px] flex items-center justify-between gap-2 text-xs text-[#525866] dark:text-slate-400">
                    <span className="whitespace-nowrap">Percentual 1° locação</span>
                    <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      = R$ {resumoAluguel.valorPagamentoLocacao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    placeholder="Ex: 20"
                    value={taxaPrimeiraLocacaoPorcentagem ? taxaPrimeiraLocacaoPorcentagem : ''}
                    onChange={(e) => setTaxaPrimeiraLocacaoPorcentagem(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1">
                  <div className="min-h-[26px] flex items-center justify-between gap-2 text-xs text-[#525866] dark:text-slate-400">
                    <span className="whitespace-nowrap">Taxa ADM (%)</span>
                    <span className="font-semibold tabular-nums whitespace-nowrap">
                      = R$ {resumoAluguel.valorTaxaAdm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    placeholder="10"
                    value={taxaAdmPorcentagem ? taxaAdmPorcentagem : ''}
                    onChange={(e) => setTaxaAdmPorcentagem(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full text-sm px-3 py-2 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] flex items-center justify-between text-xs">
                  <span className="text-[#525866] dark:text-slate-400 font-medium">Total mensal do aluguel:</span>
                  <span className="font-bold text-[#141619] dark:text-white tabular-nums text-sm">
                    R$ {resumoAluguel.totalMensalRecorrente.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between text-xs">
                  <span className="text-emerald-800 dark:text-emerald-300 font-bold">Base pagamento de locação:</span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 tabular-nums text-sm">
                    R$ {resumoAluguel.baseCalculoComissao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Corretores Responsáveis (opcional e desmarcado por padrão) */}
            <div className="p-4 bg-[#F7F6F2] dark:bg-[#0D1014] rounded-xl border border-[#E2DFD7] dark:border-[#252B37] space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <label className="text-sm font-semibold text-[#141619] dark:text-slate-200 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#B91C1C] dark:text-red-400" />
                  <span>Corretores responsáveis</span>
                </label>
                <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 tabular-nums">
                  {corretoresSelecionados.length === 0
                    ? 'Nenhum selecionado'
                    : `${corretoresSelecionados.length} selecionado${corretoresSelecionados.length > 1 ? 's' : ''}`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {listaCorretores.map(c => {
                  const isSelected = corretoresSelecionados.includes(c.nome);
                  return (
                    <button
                      type="button"
                      key={c.id || c.nome}
                      onClick={() => toggleCorretor(c.nome)}
                      className={`p-2.5 rounded-lg border text-left flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-red-50 dark:bg-red-950/40 border-[#B91C1C] dark:border-red-600'
                          : 'bg-white dark:bg-[#151921] border-[#E2DFD7] dark:border-[#252B37] hover:border-[#C9C4B8] dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                          isSelected
                            ? 'bg-[#B91C1C] text-white'
                            : 'bg-[#EFECE6] dark:bg-[#1C212B] text-[#525866] dark:text-slate-300'
                        }`}>
                          {c.nome.charAt(0)}
                        </div>
                        <div className="min-w-0 truncate">
                          <p className={`text-xs truncate ${isSelected ? 'font-bold text-[#141619] dark:text-white' : 'font-medium text-[#141619] dark:text-slate-300'}`}>
                            {c.nome}
                          </p>
                          <p className="text-xs text-[#525866] dark:text-slate-400 truncate tabular-nums">
                            {c.creci ? `CRECI ${c.creci}` : c.cargo}
                          </p>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ml-2 ${
                        isSelected
                          ? 'bg-[#B91C1C] text-white'
                          : 'border border-[#C9C4B8] dark:border-slate-600 bg-white dark:bg-[#0D1014]'
                      }`}>
                        {isSelected ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {previsaoComissoes.length > 0 && (
                <div className="pt-2 border-t border-[#E2DFD7] dark:border-[#252B37] flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#525866] dark:text-slate-400">
                    Prévia comissão (sobre base {resumoAluguel.baseCalculoComissao.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}):
                  </span>
                  {previsaoComissoes.map((com) => (
                    <span
                      key={com.nome}
                      className="px-2 py-0.5 rounded bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-slate-200 font-semibold tabular-nums"
                    >
                      {com.nome}:{' '}
                      {resumoAluguel.baseCalculoComissao > 0 && com.valor !== null
                        ? `R$ ${com.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${com.regraLabel})`
                        : `${com.regraLabel}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Botões */}
          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2DFD7] dark:border-[#252B37]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-[#525866] dark:text-slate-300 border border-[#E2DFD7] dark:border-[#252B37] hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Criar contrato</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
