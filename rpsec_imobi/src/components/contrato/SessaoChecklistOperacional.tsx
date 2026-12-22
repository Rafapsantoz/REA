import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Copy,
  Droplet,
  FileSignature,
  FileText,
  Flame,
  Heart,
  MonitorCheck,
  Shield,
  Users,
  Zap
} from 'lucide-react';
import {
  ChecklistAbertura,
  ConjugeDados,
  ContratoLocacaoCompleto,
  CotacaoSeguroDetalhe,
  GarantidorDetalhe,
  ModalidadePagamentoSeguro,
  NotaPromissoriaGarantidor,
  StatusCotacaoSeguro,
  StatusUtilidade,
  Testemunha,
  TipoGarantiaPermitida,
  TransferenciaUtilidade
} from '../../types';
import { checarEmail, checarTelefone, maskCep, maskCpf, maskData, maskRg, maskTelefone } from '../../utils/masks';
import { buscarEnderecoPorCep } from '../../utils/cep';
import {
  exigeNotaPromissoria,
  obterNotaPromissoriaGarantidor,
  obterTiposGarantiaAtivos
} from '../../utils/garantias';
import { gerarMensagemWhatsAppFiador, gerarMensagemWhatsAppTestemunhas } from '../../utils/whatsappFicha';
import { useToast } from '../Toast';
import { MoedaInput } from '../MoedaInput';

interface SessaoChecklistOperacionalProps {
  contrato: ContratoLocacaoCompleto;
  onChangeContrato: (atualizado: ContratoLocacaoCompleto) => void;
  afterGarantidorSlot?: React.ReactNode;
}

interface ConfigGarantia {
  id: TipoGarantiaPermitida;
  titulo: string;
  labelQuem: string;
  placeholderQuem: string;
  labelValor: string;
  exigeCamposFiador?: boolean;
}

const OPCOES_GARANTIA: ConfigGarantia[] = [
  {
    id: 'caucao',
    titulo: 'Caução',
    labelQuem: 'Quem é o garantidor',
    placeholderQuem: 'Nome do responsável pela caução ou locatário',
    labelValor: 'Valor da caução (R$)'
  },
  {
    id: 'capitalizacao',
    titulo: 'Capitalização',
    labelQuem: 'Quem é o garantidor',
    placeholderQuem: 'Seguradora ou titular da capitalização',
    labelValor: 'Valor do título (R$)'
  },
  {
    id: 'seguro_fianca',
    titulo: 'Seguro Fiança',
    labelQuem: 'Quem',
    placeholderQuem: 'Seguradora ou garantidor',
    labelValor: 'Valor do seguro fiança (R$)'
  },
  {
    id: 'fiador',
    titulo: 'Fiador Tradicional',
    labelQuem: 'Nome completo do fiador',
    placeholderQuem: 'Nome completo do fiador tradicional',
    labelValor: 'Valor de referência ou renda (R$)',
    exigeCamposFiador: true
  },
  {
    id: 'manoel_jeronimo',
    titulo: 'Manoel Jerônimo',
    labelQuem: 'Quem é o garantidor',
    placeholderQuem: 'Manoel Jerônimo Imóveis',
    labelValor: 'Valor garantido (R$)'
  }
];

interface ConfigUtilidade {
  chave: 'transferenciaAgua' | 'transferenciaLuz';
  titulo: string;
  placeholderMedidor: string;
  corTitulo: string;
  corCheck: string;
  icone: 'agua' | 'luz';
}

const UTILIDADES_CONFIG: ConfigUtilidade[] = [
  {
    chave: 'transferenciaAgua',
    titulo: 'Água e esgoto — Sabesp e SAE',
    placeholderMedidor: 'Ex: 00452 m³',
    corTitulo: 'text-sky-600 dark:text-sky-400',
    corCheck: 'text-sky-600',
    icone: 'agua'
  },
  {
    chave: 'transferenciaLuz',
    titulo: 'Energia elétrica — CPFL',
    placeholderMedidor: 'Ex: 12450 kWh',
    corTitulo: 'text-amber-600 dark:text-amber-400',
    corCheck: 'text-amber-600',
    icone: 'luz'
  }
];

const STATUS_UTILIDADE_OPCOES: Array<{ id: StatusUtilidade; label: string; ativaClass: string }> = [
  {
    id: 'elaborado',
    label: 'Elaborado',
    ativaClass: 'bg-sky-600 text-white border-sky-600'
  },
  {
    id: 'pendente',
    label: 'Pendente',
    ativaClass: 'bg-amber-600 text-white border-amber-600'
  },
  {
    id: 'finalizado',
    label: 'Finalizado',
    ativaClass: 'bg-emerald-700 text-white border-emerald-700'
  }
];

const CERTIDAO_ESTADO_CIVIL: Record<'solteiro' | 'casado' | 'divorciado' | 'viuvo', string> = {
  solteiro: 'Certidão de Nascimento',
  casado: 'Certidão de Casamento',
  divorciado: 'Casamento c/ Averbação de Divórcio',
  viuvo: 'Casamento e Averbação de Óbito'
};

function obterDetalheGarantia(checklist: ChecklistAbertura, tipo: TipoGarantiaPermitida): GarantidorDetalhe {
  return (
    checklist.garantidoresDetalhes?.[tipo] || {
      quem: '',
      valor: undefined,
      cpf: '',
      telefone: '',
      matriculaOuReferencia: '',
      conferido: Boolean(checklist.analiseGarantidor),
      obs: ''
    }
  );
}

function obterStatusUtilidade(u: TransferenciaUtilidade): StatusUtilidade {
  if (u.status) return u.status;
  if (u.concluido) return 'finalizado';
  if (u.elaboracaoProcuracao || u.procuracaoPreenchida) return 'elaborado';
  return 'pendente';
}

export const SessaoChecklistOperacional: React.FC<SessaoChecklistOperacionalProps> = ({
  contrato,
  onChangeContrato,
  afterGarantidorSlot
}) => {
  const { showToast } = useToast();
  const checklist = contrato.checklistAbertura;

  const preencherPorCepFiador = async (
    cepRaw: string,
    onAplicar: (dados: { cep: string; endereco: string; bairro: string; cidade: string }) => void
  ) => {
    const masked = maskCep(cepRaw);
    const limpo = masked.replace(/\D/g, '');
    if (limpo.length === 8) {
      const end = await buscarEnderecoPorCep(limpo);
      if (end) {
        onAplicar({
          cep: masked,
          endereco: end.logradouro,
          bairro: end.bairro,
          cidade: end.cidade
        });
        showToast('Endereço preenchido via CEP!', 'success');
      } else {
        showToast('CEP não encontrado.', 'info');
      }
    }
  };

  const tiposAtivos: TipoGarantiaPermitida[] = obterTiposGarantiaAtivos(checklist);
  const [abaPromissoriaAtiva, setAbaPromissoriaAtiva] = useState<TipoGarantiaPermitida | null>(null);
  const tipoPromissoriaAtual: TipoGarantiaPermitida | undefined =
    abaPromissoriaAtiva && tiposAtivos.includes(abaPromissoriaAtiva)
      ? abaPromissoriaAtiva
      : tiposAtivos[0];

  const atualizarNotaPromissoria = (
    tipo: TipoGarantiaPermitida,
    patch: Partial<NotaPromissoriaGarantidor>
  ) => {
    const atual = obterNotaPromissoriaGarantidor(checklist, tipo);
    const proximo: NotaPromissoriaGarantidor = { ...atual, ...patch };
    const mapaAtualizado: Partial<Record<TipoGarantiaPermitida, NotaPromissoriaGarantidor>> = {
      ...(checklist.notasPromissoriasPorGarantidor || {}),
      [tipo]: proximo
    };

    const ehPrincipal = tipo === tiposAtivos[0] || tipo === 'manoel_jeronimo' || tipo === 'fiador';
    atualizarChecklist({
      notasPromissoriasPorGarantidor: mapaAtualizado,
      ...(ehPrincipal
        ? {
            notaPromissoriaPreenchida: proximo.preenchida,
            notaPromissoriaAssinada: proximo.assinada,
            notaPromissoriaValor: proximo.valor,
            notaPromissoriaQtdVencimento: proximo.qtdVencimento,
            notaPromissoriaObs: proximo.obs
          }
        : {})
    });
  };

  const atualizarChecklist = (patch: Partial<ChecklistAbertura>) => {
    onChangeContrato({
      ...contrato,
      checklistAbertura: {
        ...checklist,
        ...patch
      }
    });
  };

  const toggleTipoGarantia = (id: TipoGarantiaPermitida) => {
    const jaAtivo = tiposAtivos.includes(id);
    const proxima = jaAtivo
      ? tiposAtivos.filter((item) => item !== id)
      : [...tiposAtivos, id];

    const detalhesAtuais = checklist.garantidoresDetalhes || {};
    const novosDetalhes = { ...detalhesAtuais };
    if (!jaAtivo && !novosDetalhes[id]) {
      novosDetalhes[id] = {
        quem: id === 'manoel_jeronimo' ? 'Manoel Jerônimo Imóveis' : '',
        valor: id === 'caucao' ? contrato.valores.caucaoValor || 0 : undefined,
        cpf: '',
        telefone: '',
        matriculaOuReferencia: '',
        somarNoAluguel: false,
        conferido: false,
        obs: ''
      };
    }

    const todosConferidos = proxima.length > 0 && proxima.every((t) => novosDetalhes[t]?.conferido);

    atualizarChecklist({
      tipoGarantidor: proxima[0] || 'caucao',
      tiposGarantidor: proxima,
      garantidoresDetalhes: novosDetalhes,
      analiseGarantidor: todosConferidos
    });
  };

  const atualizarDetalheGarantia = (tipo: TipoGarantiaPermitida, patch: Partial<GarantidorDetalhe>) => {
    const atual = obterDetalheGarantia(checklist, tipo);
    const atualizado: GarantidorDetalhe = { ...atual, ...patch };
    const novosDetalhes = {
      ...(checklist.garantidoresDetalhes || {}),
      [tipo]: atualizado
    };
    const todosConferidos = tiposAtivos.every((t) => novosDetalhes[t]?.conferido);

    onChangeContrato({
      ...contrato,
      valores:
        tipo === 'caucao' && patch.valor !== undefined
          ? { ...contrato.valores, caucaoValor: patch.valor }
          : contrato.valores,
      checklistAbertura: {
        ...checklist,
        garantidoresDetalhes: novosDetalhes,
        analiseGarantidor: todosConferidos
      }
    });
  };

  const atualizarUtilidade = (
    chave: 'transferenciaAgua' | 'transferenciaLuz',
    patch: Partial<TransferenciaUtilidade>
  ) => {
    const atual = checklist[chave];
    const proximo: TransferenciaUtilidade = { ...atual, ...patch };

    if (patch.elaboracaoProcuracao !== undefined) {
      proximo.procuracaoPreenchida = patch.elaboracaoProcuracao;
    }
    if (patch.assinaturaOutorgante !== undefined || patch.assinaturaOutorgado !== undefined) {
      const outorgante = proximo.assinaturaOutorgante ?? proximo.procuracaoAssinada;
      const outorgado = proximo.assinaturaOutorgado ?? proximo.procuracaoAssinada;
      proximo.procuracaoAssinada = Boolean(outorgante && outorgado);
    }
    if (patch.dataEncaminhamento !== undefined) {
      proximo.dataSolicitacao = patch.dataEncaminhamento;
    }
    if (patch.status !== undefined) {
      proximo.concluido = patch.status === 'finalizado';
    }

    atualizarChecklist({ [chave]: proximo });
  };

  const temFiador = tiposAtivos.includes('fiador');
  const temSeguroFianca = tiposAtivos.includes('seguro_fianca');
  const precisaNotaPromissoria = exigeNotaPromissoria(checklist);
  const offsetTopic = temSeguroFianca ? 1 : 0;

  const atualizarAssinaturaLocacao = (
    campo:
      | 'assinaturaContratoLocador'
      | 'assinaturaContratoLocatario'
      | 'assinaturaContratoFiador'
      | 'assinaturaContratoTestemunhas',
    valor: boolean
  ) => {
    const prox = { ...checklist, [campo]: valor };
    const todasAssinadas = Boolean(
      prox.assinaturaContratoLocador &&
      prox.assinaturaContratoLocatario &&
      prox.assinaturaContratoTestemunhas &&
      (!temFiador || prox.assinaturaContratoFiador)
    );
    atualizarChecklist({
      [campo]: valor,
      assinaturaContratoLocacao: todasAssinadas
    });
  };

  const atualizarAssinaturaPrestador = (
    campo:
      | 'assinaturaPrestadorContratado'
      | 'assinaturaPrestadorContratante'
      | 'assinaturaPrestadorTestemunhas',
    valor: boolean
  ) => {
    const prox = { ...checklist, [campo]: valor };
    const todasAssinadas = Boolean(
      prox.assinaturaPrestadorContratado &&
      prox.assinaturaPrestadorContratante &&
      prox.assinaturaPrestadorTestemunhas
    );
    atualizarChecklist({
      [campo]: valor,
      assinaturaContratoPrestacao: todasAssinadas
    });
  };

  return (
    <>
      {/* COTAÇÃO DE SEGURO INCÊNDIO E SEGURO FIANÇA (ANTES DO GARANTIDOR) */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Cotação de Seguro Incêndio e Seguro Fiança
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Defina como fazer a cotação, modalidade de pagamento (mensal ou à vista), valor e seguradora contratada antes do garantidor.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {([
            {
              chave: 'cotacaoSeguroIncendio' as const,
              titulo: 'Cotação de Seguro Incêndio',
              corTitulo: 'text-orange-600 dark:text-orange-400',
              placeholderComo: 'Ex.: Enviar área, valor do imóvel e atividade para corretora parceira'
            },
            {
              chave: 'cotacaoSeguroFianca' as const,
              titulo: 'Cotação de Seguro Fiança',
              corTitulo: 'text-indigo-600 dark:text-indigo-400',
              placeholderComo: 'Ex.: Analisar CPF/renda do interessado na seguradora antes de aprovar'
            }
          ]).map((cfg) => {
            const legadoIncendio: CotacaoSeguroDetalhe =
              cfg.chave === 'cotacaoSeguroIncendio'
                ? {
                    status: checklist.seguroIncendioApolice
                      ? 'contratada'
                      : checklist.seguroIncendioCotado
                        ? 'aprovada'
                        : 'pendente',
                    comoFazer: '',
                    seguradora: checklist.seguradoraNome || '',
                    valorCotacao: checklist.seguroIncendioValor || undefined,
                    modalidadePagamento: checklist.seguroIncendioFormaPagamento === 'a_vista' ? 'a_vista' : 'mensal',
                    numeroPropostaApolice: checklist.seguradoraApoliceNumero || '',
                    obs: checklist.seguroIncendioObs || ''
                  }
                : {
                    status: 'pendente',
                    comoFazer: '',
                    seguradora: '',
                    valorCotacao: undefined,
                    modalidadePagamento: 'mensal',
                    numeroPropostaApolice: '',
                    obs: ''
                  };

            const cot: CotacaoSeguroDetalhe = {
              ...legadoIncendio,
              ...(checklist[cfg.chave] || {})
            };

            const atualizarCotacao = (patch: Partial<CotacaoSeguroDetalhe>) => {
              const proxima: CotacaoSeguroDetalhe = { ...cot, ...patch };
              const extraIncendio: Partial<ChecklistAbertura> =
                cfg.chave === 'cotacaoSeguroIncendio'
                  ? {
                      seguradoraNome: proxima.seguradora || '',
                      seguradoraApoliceNumero: proxima.numeroPropostaApolice || '',
                      seguroIncendioValor: Number(proxima.valorCotacao) || 0,
                      seguroIncendioFormaPagamento: proxima.modalidadePagamento === 'a_vista' ? 'a_vista' : 'parcelado',
                      seguroIncendioCotado:
                        proxima.status === 'aprovada' || proxima.status === 'contratada' || proxima.status === 'nao_aplicavel',
                      seguroIncendioApolice:
                        proxima.status === 'contratada' || proxima.status === 'nao_aplicavel',
                      seguroIncendioObs: proxima.obs || ''
                    }
                  : {};

              atualizarChecklist({
                [cfg.chave]: proxima,
                ...extraIncendio
              });
            };

            const opcoesStatus: Array<{ id: StatusCotacaoSeguro; label: string }> = [
              { id: 'pendente', label: 'Pendente' },
              { id: 'cotando', label: 'Cotando' },
              { id: 'aprovada', label: 'Aprovada' },
              { id: 'contratada', label: 'Contratada' },
              { id: 'nao_aplicavel', label: 'Não aplicável' }
            ];

            return (
              <div
                key={cfg.chave}
                className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className={`text-xs font-bold flex items-center gap-1.5 ${cfg.corTitulo}`}>
                    <Flame className="w-4 h-4" />
                    {cfg.titulo}
                  </span>

                  <select
                    aria-label={`Status da ${cfg.titulo}`}
                    value={cot.status}
                    onChange={(e) => atualizarCotacao({ status: e.target.value as StatusCotacaoSeguro })}
                    className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  >
                    {opcoesStatus.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-xs">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Como fazer a cotação
                  </label>
                  <input
                    type="text"
                    placeholder={cfg.placeholderComo}
                    value={cot.comoFazer || ''}
                    onChange={(e) => atualizarCotacao({ comoFazer: e.target.value })}
                    className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Seguradora contratada
                    </label>
                    <input
                      type="text"
                      placeholder="Ex.: Porto Seguro, Tokio Marine"
                      value={cot.seguradora || ''}
                      onChange={(e) => atualizarCotacao({ seguradora: e.target.value })}
                      className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Valor da cotação (R$)
                      </label>
                      <label
                        title={
                          (cot.modalidadePagamento || 'mensal') === 'mensal'
                            ? 'Somar esta cotação mensal na composição do aluguel'
                            : 'Disponível apenas quando o pagamento da cotação for Mensal'
                        }
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          (cot.modalidadePagamento || 'mensal') === 'mensal'
                            ? 'text-slate-700 dark:text-slate-200 cursor-pointer'
                            : 'text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={(cot.modalidadePagamento || 'mensal') !== 'mensal'}
                          checked={
                            (cot.modalidadePagamento || 'mensal') === 'mensal' &&
                            Boolean(cot.somarNoAluguel)
                          }
                          onChange={(e) => atualizarCotacao({ somarNoAluguel: e.target.checked })}
                          className="rounded text-[#B91C1C] w-3.5 h-3.5"
                        />
                        <span>Somar</span>
                      </label>
                    </div>
                    <MoedaInput
                      value={cot.valorCotacao}
                      onChangeValue={(val) =>
                        atualizarCotacao({
                          valorCotacao: val > 0 ? val : undefined
                        })
                      }
                      className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs items-end">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Pagamento da cotação
                    </label>
                    <div className="inline-flex w-full rounded-lg bg-slate-100 dark:bg-slate-950 p-0.5 border border-slate-200 dark:border-slate-800">
                      {([
                        { id: 'mensal', label: 'Mensal' },
                        { id: 'a_vista', label: 'À vista' }
                      ] as Array<{ id: ModalidadePagamentoSeguro; label: string }>).map((mod) => (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() =>
                            atualizarCotacao({
                              modalidadePagamento: mod.id,
                              ...(mod.id === 'a_vista' ? { somarNoAluguel: false } : {})
                            })
                          }
                          className={`flex-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            (cot.modalidadePagamento || 'mensal') === mod.id
                              ? 'bg-[#B91C1C] text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {mod.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Número da proposta ou apólice
                    </label>
                    <input
                      type="text"
                      placeholder="Opcional"
                      value={cot.numeroPropostaApolice || ''}
                      onChange={(e) => atualizarCotacao({ numeroPropostaApolice: e.target.value })}
                      className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Observação
                  </label>
                  <input
                    type="text"
                    placeholder="Condições, parcelas, carência ou detalhes..."
                    value={cot.obs || ''}
                    onChange={(e) => atualizarCotacao({ obs: e.target.value })}
                    className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. CHECKLIST INFORMAÇÃO DO GARANTIDOR */}
      <div id="pendencia-garantidores" className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                4. Informação do Garantidor
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Selecione uma ou mais modalidades para abrir os campos específicos de preenchimento.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 tabular-nums">
            {tiposAtivos.length} {tiposAtivos.length === 1 ? 'selecionada' : 'selecionadas'}
          </span>
        </div>

        {/* Botões de seleção das modalidades permitidas */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {OPCOES_GARANTIA.map((op) => {
            const ativo = tiposAtivos.includes(op.id);
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => toggleTipoGarantia(op.id)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  ativo
                    ? 'bg-indigo-50 text-indigo-800 border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700'
                    : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <span>{op.titulo}</span>
                {ativo && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Checklists condicionais abertos para cada garantia selecionada */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {OPCOES_GARANTIA.filter((op) => tiposAtivos.includes(op.id)).map((op) => {
            const det = obterDetalheGarantia(checklist, op.id);
            const valorExibido =
              op.id === 'caucao' && det.valor === undefined
                ? contrato.valores.caucaoValor ?? ''
                : det.valor ?? '';

            return (
              <div
                key={op.id}
                className={`p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 animate-fade-in ${
                  op.exigeCamposFiador ? 'md:col-span-2' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    {op.titulo}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {op.exigeCamposFiador && (
                      <>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.possuiConjuge || det.conjuge)}
                            onChange={(e) => {
                              const marcado = e.target.checked;
                              atualizarDetalheGarantia(op.id, {
                                possuiConjuge: marcado,
                                conjuge: marcado
                                  ? det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true }
                                  : undefined
                              });
                            }}
                            className="rounded text-rose-600 w-3.5 h-3.5"
                          />
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              det.possuiConjuge || det.conjuge
                                ? 'text-rose-500 fill-rose-500'
                                : 'text-slate-400'
                            }`}
                          />
                          <span>Possui Cônjuge</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(gerarMensagemWhatsAppFiador(contrato));
                            showToast('Ficha completa do Fiador copiada para enviar no WhatsApp.', 'success');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copiar ficha WhatsApp</span>
                        </button>
                      </>
                    )}
                    <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={det.conferido}
                        onChange={(e) => atualizarDetalheGarantia(op.id, { conferido: e.target.checked })}
                        className="rounded text-emerald-600 w-4 h-4"
                      />
                      <span className={det.conferido ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}>
                        {det.conferido ? 'Conferido' : 'Pendente'}
                      </span>
                    </label>
                  </div>
                </div>

                {!op.exigeCamposFiador ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          {op.labelQuem}
                        </label>
                        <input
                          type="text"
                          placeholder={op.placeholderQuem}
                          value={det.quem}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { quem: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          {op.labelValor}
                        </label>
                        <MoedaInput
                          value={typeof valorExibido === 'number' ? valorExibido : undefined}
                          onChangeValue={(val) =>
                            atualizarDetalheGarantia(op.id, {
                              valor: val > 0 ? val : undefined
                            })
                          }
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                        />
                      </div>
                    </div>

                    {(op.id === 'seguro_fianca' || op.id === 'manoel_jeronimo') && (
                      <label className="flex items-center gap-2 p-2.5 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 text-xs font-semibold text-indigo-900 dark:text-indigo-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(det.somarNoAluguel)}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { somarNoAluguel: e.target.checked })}
                          className="rounded text-indigo-600 w-4 h-4"
                        />
                        <span>Somar valor no aluguel mensal (não entra na base de comissão)</span>
                      </label>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Dados do Fiador (12 campos exatos do formulário do Manoel) */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Nome do Fiador
                        </label>
                        <input
                          type="text"
                          placeholder="Nome completo do fiador"
                          value={det.quem}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { quem: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Profissão
                        </label>
                        <input
                          type="text"
                          placeholder="Profissão do fiador"
                          value={det.profissao || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { profissao: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Estado Civil
                        </label>
                        <select
                          value={det.estadoCivil || 'solteiro'}
                          onChange={(e) => {
                            const ec = e.target.value as NonNullable<GarantidorDetalhe['estadoCivil']>;
                            atualizarDetalheGarantia(op.id, { estadoCivil: ec });
                          }}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        >
                          <option value="solteiro">Solteiro</option>
                          <option value="casado">Casado</option>
                          <option value="divorciado">Divorciado</option>
                          <option value="viuvo">Viúvo</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Renda Estimada (R$)
                        </label>
                        <MoedaInput
                          value={det.rendaEstimada}
                          onChangeValue={(val) =>
                            atualizarDetalheGarantia(op.id, {
                              rendaEstimada: val > 0 ? val : undefined
                            })
                          }
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          CPF
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={14}
                          placeholder="000.000.000-00"
                          value={det.cpf || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { cpf: maskCpf(e.target.value) })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          RG
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          placeholder="RG / CIN (qualquer UF)"
                          value={det.rg || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { rg: maskRg(e.target.value) })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Telefone
                        </label>
                        <input
                          type="tel"
                          inputMode="tel"
                          maxLength={15}
                          placeholder="(19) 99999-9999"
                          value={det.telefone || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { telefone: maskTelefone(e.target.value) })}
                          className={`w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border tabular-nums ${
                            checarTelefone(det.telefone) === 'invalido'
                              ? 'border-amber-500'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          E-mail
                        </label>
                        <input
                          type="email"
                          placeholder="fiador@exemplo.com"
                          value={det.email || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { email: e.target.value })}
                          className={`w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border ${
                            checarEmail(det.email) === 'invalido'
                              ? 'border-amber-500'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          CEP
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={9}
                          placeholder="00000-000"
                          value={det.cep || ''}
                          onChange={(e) => {
                            const val = maskCep(e.target.value);
                            atualizarDetalheGarantia(op.id, { cep: val });
                            preencherPorCepFiador(val, (end) =>
                              atualizarDetalheGarantia(op.id, {
                                cep: end.cep,
                                endereco: end.endereco || det.endereco,
                                bairro: end.bairro || det.bairro,
                                cidade: end.cidade || det.cidade
                              })
                            );
                          }}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          End. Fixo
                        </label>
                        <input
                          type="text"
                          placeholder="Rua, avenida..."
                          value={det.endereco || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { endereco: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Nº
                        </label>
                        <input
                          type="text"
                          placeholder="Nº"
                          value={det.numero || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { numero: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Complemento
                        </label>
                        <input
                          type="text"
                          placeholder="Apto, bloco..."
                          value={det.complemento || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { complemento: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Bairro
                        </label>
                        <input
                          type="text"
                          value={det.bairro || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { bairro: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Cidade
                        </label>
                        <input
                          type="text"
                          value={det.cidade || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { cidade: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                    </div>

                    {/* Cônjuge do Fiador (controlado apenas pela flag Possui Cônjuge) */}
                    {(det.possuiConjuge || det.conjuge) && (
                      <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-200 dark:border-indigo-900/60 space-y-2 animate-fade-in">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                            Dados do Cônjuge do Fiador
                          </span>
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={det.conjuge?.mesmoEnderecoTitular ?? true}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '' };
                                atualizarDetalheGarantia(op.id, {
                                  conjuge: { ...atualConj, mesmoEnderecoTitular: e.target.checked }
                                });
                              }}
                              className="rounded text-indigo-600"
                            />
                            <span>Mesmo endereço do fiador</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            placeholder="Nome do Cônjuge *"
                            value={det.conjuge?.nome || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, { conjuge: { ...atualConj, nome: e.target.value } });
                            }}
                            className="sm:col-span-2 text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                          />
                          <input
                            type="text"
                            placeholder="Profissão"
                            value={det.conjuge?.profissao || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, { conjuge: { ...atualConj, profissao: e.target.value } });
                            }}
                            className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                          />
                          <input
                            type="number"
                            placeholder="Renda Estimada (R$)"
                            value={det.conjuge?.rendaEstimada || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, {
                                conjuge: { ...atualConj, rendaEstimada: Number(e.target.value) }
                              });
                            }}
                            className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={14}
                            placeholder="CPF do Cônjuge"
                            value={det.conjuge?.cpf || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, {
                                conjuge: { ...atualConj, cpf: maskCpf(e.target.value) }
                              });
                            }}
                            className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                          />
                          <input
                            type="text"
                            maxLength={20}
                            placeholder="RG / CIN do Cônjuge"
                            value={det.conjuge?.rg || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, {
                                conjuge: { ...atualConj, rg: maskRg(e.target.value) }
                              });
                            }}
                            className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                          />
                          <input
                            type="tel"
                            maxLength={15}
                            placeholder="Telefone"
                            value={det.conjuge?.telefone || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, {
                                conjuge: { ...atualConj, telefone: maskTelefone(e.target.value) }
                              });
                            }}
                            className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                          />
                          <input
                            type="email"
                            placeholder="E-mail"
                            value={det.conjuge?.email || ''}
                            onChange={(e) => {
                              const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true };
                              atualizarDetalheGarantia(op.id, { conjuge: { ...atualConj, email: e.target.value } });
                            }}
                            className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                          />
                        </div>

                        {det.conjuge?.mesmoEnderecoTitular === false && (
                          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                            <input
                              type="text"
                              maxLength={9}
                              placeholder="CEP"
                              value={det.conjuge?.cep || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                const val = maskCep(e.target.value);
                                atualizarDetalheGarantia(op.id, {
                                  conjuge: { ...atualConj, cep: val }
                                });
                                preencherPorCepFiador(val, (end) =>
                                  atualizarDetalheGarantia(op.id, {
                                    conjuge: {
                                      ...atualConj,
                                      cep: end.cep,
                                      endereco: end.endereco || atualConj.endereco,
                                      bairro: end.bairro || atualConj.bairro,
                                      cidade: end.cidade || atualConj.cidade
                                    }
                                  })
                                );
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                            />
                            <input
                              type="text"
                              placeholder="End."
                              value={det.conjuge?.endereco || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                atualizarDetalheGarantia(op.id, {
                                  conjuge: { ...atualConj, endereco: e.target.value }
                                });
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                            />
                            <input
                              type="text"
                              placeholder="Nº"
                              value={det.conjuge?.numero || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                atualizarDetalheGarantia(op.id, {
                                  conjuge: { ...atualConj, numero: e.target.value }
                                });
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                            />
                            <input
                              type="text"
                              placeholder="Complemento"
                              value={det.conjuge?.complemento || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                atualizarDetalheGarantia(op.id, {
                                  conjuge: { ...atualConj, complemento: e.target.value }
                                });
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                            />
                            <input
                              type="text"
                              placeholder="Bairro"
                              value={det.conjuge?.bairro || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                atualizarDetalheGarantia(op.id, { conjuge: { ...atualConj, bairro: e.target.value } });
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                            />
                            <input
                              type="text"
                              placeholder="Cidade"
                              value={det.conjuge?.cidade || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                atualizarDetalheGarantia(op.id, { conjuge: { ...atualConj, cidade: e.target.value } });
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Imóvel como Garantia */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Imóvel como garantia
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                            Endereço do imóvel dado como garantia
                          </label>
                          <input
                            type="text"
                            placeholder="Rua, nº, bairro e cidade do imóvel"
                            value={det.imovelGarantiaEndereco || ''}
                            onChange={(e) =>
                              atualizarDetalheGarantia(op.id, { imovelGarantiaEndereco: e.target.value })
                            }
                            className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                            Matrícula atualizada do imóvel
                          </label>
                          <input
                            type="text"
                            placeholder="Nº da matrícula"
                            value={det.matriculaOuReferencia || ''}
                            onChange={(e) =>
                              atualizarDetalheGarantia(op.id, { matriculaOuReferencia: e.target.value })
                            }
                            className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Discriminação do bem do garantidor
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Descreva os detalhes do imóvel ou bem dado em garantia (metragem, confrontações, cartório, registro...)"
                          value={det.discriminacaoBemGarantidor || ''}
                          onChange={(e) =>
                            atualizarDetalheGarantia(op.id, { discriminacaoBemGarantidor: e.target.value })
                          }
                          className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 resize-none"
                        />
                      </div>
                    </div>

                    {/* Cópias dos Documentos & Comprovações de Renda do Fiador */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Cópias dos documentos e comprovações
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-[11px]">
                        <label className="flex items-center gap-1.5 cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.docRgCpfCnh)}
                            onChange={(e) => atualizarDetalheGarantia(op.id, { docRgCpfCnh: e.target.checked })}
                            className="rounded text-indigo-600"
                          />
                          <span>RG/CPF ou CNH</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.comprovanteEndereco)}
                            onChange={(e) =>
                              atualizarDetalheGarantia(op.id, { comprovanteEndereco: e.target.checked })
                            }
                            className="rounded text-indigo-600"
                          />
                          <span>Comp. End. Atualizado</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.certidaoEstadoCivil)}
                            onChange={(e) =>
                              atualizarDetalheGarantia(op.id, { certidaoEstadoCivil: e.target.checked })
                            }
                            className="rounded text-indigo-600"
                          />
                          <span title={CERTIDAO_ESTADO_CIVIL[det.estadoCivil || 'solteiro']}>
                            Estado Civil ({(det.estadoCivil || 'solteiro') === 'casado' ? 'Casamento' : 'Certidão'})
                          </span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.comprovacaoRendaHolerite)}
                            onChange={(e) =>
                              atualizarDetalheGarantia(op.id, { comprovacaoRendaHolerite: e.target.checked })
                            }
                            className="rounded text-indigo-600"
                          />
                          <span>Holerite (3 últimos)</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.comprovacaoRendaIrpfAmbos)}
                            onChange={(e) =>
                              atualizarDetalheGarantia(op.id, { comprovacaoRendaIrpfAmbos: e.target.checked })
                            }
                            className="rounded text-indigo-600"
                          />
                          <span>IRPF de ambos (se casado)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Obs ({op.titulo})
                  </label>
                  <textarea
                    rows={2}
                    placeholder={`Observações sobre ${op.titulo.toLowerCase()}...`}
                    value={det.obs}
                    onChange={(e) => atualizarDetalheGarantia(op.id, { obs: e.target.value })}
                    className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-none"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Nota Promissória em abas (uma por garantidor selecionado quando existe Fiador ou Manoel Jerônimo) */}
        {precisaNotaPromissoria && tipoPromissoriaAtual && (() => {
          const notaAtual = obterNotaPromissoriaGarantidor(checklist, tipoPromissoriaAtual);
          const nomeGarantidorTab = (tipo: TipoGarantiaPermitida) => {
            if (tipo === 'manoel_jeronimo') return 'Manoel';
            if (tipo === 'seguro_fianca') return 'Seguro';
            if (tipo === 'fiador') return 'Fiador';
            if (tipo === 'caucao') return 'Caução';
            if (tipo === 'capitalizacao') return 'Capitalização';
            return tipo;
          };

          return (
            <div
              id="pendencia-nota-promissoria"
              data-testid="secao-nota-promissoria"
              className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-amber-300/80 dark:border-amber-800/70 space-y-3 animate-fade-in transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileSignature className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                      Nota promissória ({tiposAtivos.length} {tiposAtivos.length === 1 ? 'garantidor' : 'garantidores'})
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Preencha uma nota promissória por garantidor selecionado nas abas abaixo.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(notaAtual.preenchida)}
                      onChange={(e) =>
                        atualizarNotaPromissoria(tipoPromissoriaAtual, { preenchida: e.target.checked })
                      }
                      className="rounded text-amber-600 w-4 h-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Nota Promissória Preenchida
                    </span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(notaAtual.assinada)}
                      onChange={(e) =>
                        atualizarNotaPromissoria(tipoPromissoriaAtual, { assinada: e.target.checked })
                      }
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Nota Promissória Assinada
                    </span>
                  </label>
                </div>
              </div>

              {/* Abas por garantidor selecionado */}
              <div role="tablist" aria-label="Notas promissórias por garantidor" className="flex flex-wrap gap-1.5">
                {tiposAtivos.map((tipo) => {
                  const npTab = obterNotaPromissoriaGarantidor(checklist, tipo);
                  const completa = Boolean(npTab.preenchida && npTab.assinada);
                  const ativa = tipo === tipoPromissoriaAtual;
                  return (
                    <button
                      key={`np-tab-${tipo}`}
                      type="button"
                      role="tab"
                      aria-selected={ativa}
                      onClick={() => setAbaPromissoriaAtiva(tipo)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        ativa
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          completa
                            ? (ativa ? 'bg-emerald-300' : 'bg-emerald-500')
                            : (ativa ? 'bg-amber-200' : 'bg-amber-500')
                        }`}
                      />
                      <span>Promissória {nomeGarantidorTab(tipo)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Valor da Nota Promissória ({nomeGarantidorTab(tipoPromissoriaAtual)}) (R$)
                  </label>
                  <MoedaInput
                    value={notaAtual.valor}
                    onChangeValue={(val) =>
                      atualizarNotaPromissoria(tipoPromissoriaAtual, {
                        valor: val > 0 ? val : undefined
                      })
                    }
                    className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Quantidade e vencimento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 1x à vista ou 12 parcelas (venc. dia 10)"
                    value={notaAtual.qtdVencimento || ''}
                    onChange={(e) =>
                      atualizarNotaPromissoria(tipoPromissoriaAtual, { qtdVencimento: e.target.value })
                    }
                    className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Observação da nota promissória ({nomeGarantidorTab(tipoPromissoriaAtual)})
                </label>
                <textarea
                  rows={2}
                  placeholder="Observações sobre emissão, assinaturas ou guarda da nota promissória..."
                  value={notaAtual.obs || ''}
                  onChange={(e) =>
                    atualizarNotaPromissoria(tipoPromissoriaAtual, { obs: e.target.value })
                  }
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-none"
                />
              </div>
            </div>
          );
        })()}
      </div>

      {/* 5. INFORMAÇÕES DA SEGURADORA (CONDICIONAL: SOMENTE QUANDO SEGURO FIANÇA SELECIONADO) */}
      {temSeguroFianca && (
        <div id="pendencia-seguradora" className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-fade-in transition-all">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  5. Informações da Seguradora
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Exibido automaticamente porque Seguro Fiança foi selecionado nas garantias.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={checklist.seguroIncendioCotado}
                  onChange={(e) => atualizarChecklist({ seguroIncendioCotado: e.target.checked })}
                  className="rounded text-orange-600 w-4 h-4"
                />
                <span>Cotação e dados conferidos</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={checklist.seguroIncendioApolice}
                  onChange={(e) => atualizarChecklist({ seguroIncendioApolice: e.target.checked })}
                  className="rounded text-orange-600 w-4 h-4"
                />
                <span>Apólice emitida</span>
              </label>
            </div>
          </div>

          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Seguradora
                </label>
                <input
                  type="text"
                  placeholder="Ex: Porto Seguro, Tokio Marine..."
                  value={checklist.seguradoraNome || ''}
                  onChange={(e) => atualizarChecklist({ seguradoraNome: e.target.value })}
                  className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Número da apólice ou proposta
                </label>
                <input
                  type="text"
                  placeholder="Número da apólice"
                  value={checklist.seguradoraApoliceNumero || ''}
                  onChange={(e) => atualizarChecklist({ seguradoraApoliceNumero: e.target.value })}
                  className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Valor do seguro (R$)
                </label>
                <MoedaInput
                  value={checklist.seguroIncendioValor}
                  onChangeValue={(val) => atualizarChecklist({ seguroIncendioValor: val })}
                  className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Forma e parcelas
                </label>
                <input
                  type="text"
                  placeholder="Ex: 4x de R$ 85,00"
                  value={checklist.seguroIncendioParcelas}
                  onChange={(e) => atualizarChecklist({ seguroIncendioParcelas: e.target.value })}
                  className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Observação da seguradora
              </label>
              <input
                type="text"
                placeholder="Observações da apólice ou cobertura..."
                value={checklist.seguroIncendioObs}
                onChange={(e) => atualizarChecklist({ seguroIncendioObs: e.target.value })}
                className="w-full p-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>
        </div>
      )}

      {/* SLOT DE PAGAMENTO DE COMISSÃO (APÓS GARANTIDOR) */}
      {afterGarantidorSlot}

      {/* CHECKLIST ÁGUA E LUZ */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Droplet className="w-5 h-5 text-sky-500" />
          <Zap className="w-5 h-5 text-amber-500" />
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              {5 + offsetTopic}. Água e luz — Sabesp e CPFL
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Controle completo de procuração, leitura, conta antiga, assinaturas, encaminhamento e status.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {UTILIDADES_CONFIG.map((cfg) => {
            const u = checklist[cfg.chave];
            const statusAtual = obterStatusUtilidade(u);
            const elaborada = u.elaboracaoProcuracao ?? u.procuracaoPreenchida;
            const assinaturaOutorgante = u.assinaturaOutorgante ?? u.procuracaoAssinada;
            const assinaturaOutorgado = u.assinaturaOutorgado ?? u.procuracaoAssinada;
            const dataEncaminhamento = u.dataEncaminhamento ?? u.dataSolicitacao;

            return (
              <div
                key={cfg.chave}
                id={cfg.chave === 'transferenciaAgua' ? 'pendencia-agua' : 'pendencia-luz'}
                className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className={`text-xs font-bold flex items-center gap-1.5 ${cfg.corTitulo}`}>
                    {cfg.icone === 'agua' ? <Droplet className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                    {cfg.titulo}
                  </span>

                  {/* Status (Elaborado / Pendente / Finalizado) */}
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-950 p-0.5 border border-slate-200 dark:border-slate-800">
                    {STATUS_UTILIDADE_OPCOES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => atualizarUtilidade(cfg.chave, { status: st.id })}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          statusAtual === st.id
                            ? st.ativaClass
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Checkboxes: Elaboração da procuração & Conta antiga */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <input
                      type="checkbox"
                      checked={Boolean(elaborada)}
                      onChange={(e) =>
                        atualizarUtilidade(cfg.chave, { elaboracaoProcuracao: e.target.checked })
                      }
                      className={`rounded w-4 h-4 ${cfg.corCheck}`}
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Elaboração da procuração
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <input
                      type="checkbox"
                      checked={Boolean(u.contaAntiga)}
                      onChange={(e) => atualizarUtilidade(cfg.chave, { contaAntiga: e.target.checked })}
                      className={`rounded w-4 h-4 ${cfg.corCheck}`}
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200">Conta antiga</span>
                  </label>
                </div>

                {/* Assinaturas do outorgante e do outorgado */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                    Assinaturas da procuração
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(assinaturaOutorgante)}
                        onChange={(e) =>
                          atualizarUtilidade(cfg.chave, { assinaturaOutorgante: e.target.checked })
                        }
                        className={`rounded w-4 h-4 ${cfg.corCheck}`}
                      />
                      <span className="text-slate-700 dark:text-slate-300">Assinatura do outorgante</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(assinaturaOutorgado)}
                        onChange={(e) =>
                          atualizarUtilidade(cfg.chave, { assinaturaOutorgado: e.target.checked })
                        }
                        className={`rounded w-4 h-4 ${cfg.corCheck}`}
                      />
                      <span className="text-slate-700 dark:text-slate-300">Assinatura do outorgado</span>
                    </label>
                  </div>
                </div>

                {/* Leitura do medidor & Encaminhamento (tipo data) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Leitura do medidor
                    </label>
                    <input
                      type="text"
                      placeholder={cfg.placeholderMedidor}
                      value={u.leituraMedidor}
                      onChange={(e) => atualizarUtilidade(cfg.chave, { leituraMedidor: e.target.value })}
                      className="w-full p-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Encaminhamento (Data)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="DD/MM/AAAA"
                      value={dataEncaminhamento}
                      onChange={(e) =>
                        atualizarUtilidade(cfg.chave, { dataEncaminhamento: maskData(e.target.value) })
                      }
                      className="w-full p-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                </div>

                {/* Obs */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Observação
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Observações ou número de protocolo..."
                    value={u.observacoes}
                    onChange={(e) => atualizarUtilidade(cfg.chave, { observacoes: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 resize-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. CHECKLIST DE LAUDO — LAUDO VISTORIA DE ENTRADA */}
      <div id="pendencia-vistoria" className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {6 + offsetTopic}. Laudo — Vistoria de Entrada
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Registro do início, observações e finalização do laudo de vistoria de entrada.
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={checklist.vistoriaEntradaLaudoAssinado}
              onChange={(e) =>
                atualizarChecklist({
                  vistoriaEntradaLaudoAssinado: e.target.checked,
                  vistoriaEntradaFotosAnexadas: e.target.checked
                })
              }
              className="rounded text-emerald-600 w-4 h-4"
            />
            <span className={checklist.vistoriaEntradaLaudoAssinado ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}>
              Laudo concluído e assinado
            </span>
          </label>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Início da vistoria
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="DD/MM/AAAA"
                value={checklist.vistoriaEntradaDataInicio}
                onChange={(e) =>
                  atualizarChecklist({ vistoriaEntradaDataInicio: maskData(e.target.value) })
                }
                className="w-full p-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Final da vistoria
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="DD/MM/AAAA"
                value={checklist.vistoriaEntradaDataFim}
                onChange={(e) =>
                  atualizarChecklist({ vistoriaEntradaDataFim: maskData(e.target.value) })
                }
                className="w-full p-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Obs (Laudo de vistoria de entrada)
            </label>
            <textarea
              rows={2}
              placeholder="Anotações da vistoria de entrada, estado de conservação, fotos..."
              value={checklist.vistoriaEntradaObs}
              onChange={(e) => atualizarChecklist({ vistoriaEntradaObs: e.target.value })}
              className="w-full p-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 resize-none"
            />
          </div>
        </div>
      </div>

      {/* 7. CHECKLIST VISTORIA — ELABORAÇÃO DE CONTRATO */}
      <div id="pendencia-contrato-locacao" className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {7 + offsetTopic}. Vistoria — Elaboração de Contrato
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Informação das testemunhas e assinaturas do contrato de locação.
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={checklist.elaboracaoContratoLocacao}
              onChange={(e) => atualizarChecklist({ elaboracaoContratoLocacao: e.target.checked })}
              className="rounded text-rose-600 w-4 h-4"
            />
            <span className="text-slate-700 dark:text-slate-300">Minuta elaborada</span>
          </label>
        </div>

        {/* Informação das testemunhas (dados + documentos + estado civil + renda) */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Informação das testemunhas (2)
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(gerarMensagemWhatsAppTestemunhas(contrato));
                  showToast('Ficha das Testemunhas copiada para enviar no WhatsApp.', 'success');
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copiar ficha WhatsApp</span>
              </button>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.testemunhasCompletas}
                  onChange={(e) => atualizarChecklist({ testemunhasCompletas: e.target.checked })}
                  className="rounded text-rose-600 w-4 h-4"
                />
                <span className="text-slate-700 dark:text-slate-300">Testemunhas conferidas</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[0, 1].map((idx) => {
              const test = contrato.testemunhas[idx];
              const emailStatus = checarEmail(test?.email || '');
              const telStatus = checarTelefone(test?.telefone || '');
              const atualizarTest = (patch: Partial<Testemunha>) => {
                const t = [...contrato.testemunhas];
                t[idx] = { ...(t[idx] || { nome: '', cpf: '', email: '', telefone: '' }), ...patch };
                onChangeContrato({ ...contrato, testemunhas: t });
              };

              return (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {idx + 1}ª testemunha
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      CPF, E-mail e Telefone
                    </span>
                  </div>

                  <input
                    type="text"
                    placeholder={`Nome completo da ${idx + 1}ª testemunha`}
                    value={test?.nome || ''}
                    onChange={(e) => atualizarTest({ nome: e.target.value })}
                    className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="CPF da testemunha"
                      value={test?.cpf || ''}
                      onChange={(e) => atualizarTest({ cpf: maskCpf(e.target.value) })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums self-start"
                    />
                    <div>
                      <input
                        type="email"
                        placeholder="E-mail da testemunha"
                        value={test?.email || ''}
                        onChange={(e) => atualizarTest({ email: e.target.value })}
                        className={`w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border ${
                          emailStatus === 'invalido'
                            ? 'border-rose-400 dark:border-rose-700'
                            : emailStatus === 'valido'
                              ? 'border-emerald-400 dark:border-emerald-700'
                              : 'border-slate-200 dark:border-slate-700'
                        }`}
                      />
                      {emailStatus !== 'vazio' && (
                        <span
                          className={`block text-[10px] mt-0.5 font-semibold ${
                            emailStatus === 'valido'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {emailStatus === 'valido' ? 'E-mail válido' : 'E-mail inválido'}
                        </span>
                      )}
                    </div>
                    <div>
                      <input
                        type="tel"
                        inputMode="tel"
                        maxLength={15}
                        placeholder="(00) 00000-0000"
                        value={test?.telefone || ''}
                        onChange={(e) => atualizarTest({ telefone: maskTelefone(e.target.value) })}
                        className={`w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border tabular-nums ${
                          telStatus === 'invalido'
                            ? 'border-amber-500'
                            : telStatus === 'valido'
                              ? 'border-emerald-400 dark:border-emerald-700'
                              : 'border-slate-200 dark:border-slate-700'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Assinaturas locador / locatário / fiador (caso for) / testemunhas */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileSignature className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Assinaturas de locador, locatário, fiador e testemunhas
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {temFiador ? 'Fiador obrigatório neste contrato' : 'Fiador aplicável apenas se selecionado'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaContratoLocador ?? checklist.assinaturaContratoLocacao)}
                onChange={(e) => atualizarAssinaturaLocacao('assinaturaContratoLocador', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">Assinatura Locador</span>
            </label>

            <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaContratoLocatario ?? checklist.assinaturaContratoLocacao)}
                onChange={(e) => atualizarAssinaturaLocacao('assinaturaContratoLocatario', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">Assinatura Locatário</span>
            </label>

            <label className={`p-2.5 rounded-lg border flex items-center gap-2 cursor-pointer ${
              temFiador
                ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 opacity-75'
            }`}>
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaContratoFiador ?? (temFiador && checklist.assinaturaContratoLocacao))}
                onChange={(e) => atualizarAssinaturaLocacao('assinaturaContratoFiador', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Assinatura Fiador
                </span>
                <span className="text-[10px] text-slate-500">{temFiador ? 'Obrigatória' : 'Caso houver'}</span>
              </div>
            </label>

            <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaContratoTestemunhas ?? checklist.assinaturaContratoLocacao)}
                onChange={(e) => atualizarAssinaturaLocacao('assinaturaContratoTestemunhas', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Assinatura Testemunhas
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* 8. CHECKLIST ELABORAÇÃO DE CONTRATO PRESTADOR */}
      <div id="pendencia-contrato-prestador" className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSignature className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {8 + offsetTopic}. Elaboração de Contrato Prestador
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Coleta de assinaturas do contratado, contratante e testemunhas.
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={checklist.elaboracaoContratoPrestacao}
              onChange={(e) => atualizarChecklist({ elaboracaoContratoPrestacao: e.target.checked })}
              className="rounded text-amber-600 w-4 h-4"
            />
            <span className="text-slate-700 dark:text-slate-300">Minuta elaborada</span>
          </label>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaPrestadorContratado ?? checklist.assinaturaContratoPrestacao)}
                onChange={(e) => atualizarAssinaturaPrestador('assinaturaPrestadorContratado', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Assinatura do Contratado
              </span>
            </label>

            <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaPrestadorContratante ?? checklist.assinaturaContratoPrestacao)}
                onChange={(e) => atualizarAssinaturaPrestador('assinaturaPrestadorContratante', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Assinatura do Contratante
              </span>
            </label>

            <label className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(checklist.assinaturaPrestadorTestemunhas ?? checklist.assinaturaContratoPrestacao)}
                onChange={(e) => atualizarAssinaturaPrestador('assinaturaPrestadorTestemunhas', e.target.checked)}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Assinatura das Testemunhas
              </span>
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Obs (Contrato Prestador)
            </label>
            <input
              type="text"
              placeholder="Observações do contrato de prestação de serviços..."
              value={checklist.obsContratoPrestador || ''}
              onChange={(e) => atualizarChecklist({ obsContratoPrestador: e.target.value })}
              className="w-full p-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      </div>

      {/* 9. CHECKLIST LANÇADO NO PROGRAMA */}
      <div id="pendencia-lancado-programa" className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 transition-all">
        <div className="flex items-center gap-2">
          <MonitorCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              {9 + offsetTopic}. Lançado no Programa
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Confirmação do lançamento financeiro (boletos e repasses) e observação final.
            </p>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={checklist.lancadoNoPrograma}
              onChange={(e) => atualizarChecklist({ lancadoNoPrograma: e.target.checked })}
              className="rounded text-emerald-600 w-4 h-4"
            />
            <span className={checklist.lancadoNoPrograma ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}>
              Lançado no programa (boletos e repasses ativos)
            </span>
          </label>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Observação
            </label>
            <textarea
              rows={2}
              placeholder="Observações gerais do lançamento no sistema..."
              value={checklist.obsGerais}
              onChange={(e) => atualizarChecklist({ obsGerais: e.target.value })}
              className="w-full p-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 resize-none"
            />
          </div>
        </div>
      </div>
    </>
  );
};
