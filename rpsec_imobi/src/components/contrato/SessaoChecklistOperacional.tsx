import React from 'react';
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
  GarantidorDetalhe,
  StatusUtilidade,
  Testemunha,
  TipoComprovacaoRenda,
  TipoGarantiaPermitida,
  TransferenciaUtilidade
} from '../../types';
import { checarEmail, checarTelefone, maskCep, maskCpf, maskData, maskRg, maskTelefone } from '../../utils/masks';
import { exigeNotaPromissoria, obterTiposGarantiaAtivos } from '../../utils/garantias';
import { gerarMensagemWhatsAppFiador, gerarMensagemWhatsAppTestemunhas } from '../../utils/whatsappFicha';
import { useToast } from '../Toast';

interface SessaoChecklistOperacionalProps {
  contrato: ContratoLocacaoCompleto;
  onChangeContrato: (atualizado: ContratoLocacaoCompleto) => void;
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
    placeholderQuem: 'Nome do responsável pela caução / locatário',
    labelValor: 'Valor da caução (R$)'
  },
  {
    id: 'capitalizacao',
    titulo: 'Capitalização',
    labelQuem: 'Quem é o garantidor',
    placeholderQuem: 'Seguradora / titular do título de capitalização',
    labelValor: 'Valor do título (R$)'
  },
  {
    id: 'seguro_fianca',
    titulo: 'Seguro Fiança',
    labelQuem: 'Quem',
    placeholderQuem: 'Seguradora / garantidor (ex: Porto Seguro, Tokio Marine)',
    labelValor: 'Valor do seguro fiança (R$)'
  },
  {
    id: 'fiador',
    titulo: 'Fiador Tradicional',
    labelQuem: 'Nome completo do fiador',
    placeholderQuem: 'Nome completo do fiador tradicional',
    labelValor: 'Valor de referência / renda (R$)',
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
    titulo: 'ÁGUA & ESGOTO (SABESP / SAE)',
    placeholderMedidor: 'Ex: 00452 m³',
    corTitulo: 'text-sky-600 dark:text-sky-400',
    corCheck: 'text-sky-600',
    icone: 'agua'
  },
  {
    chave: 'transferenciaLuz',
    titulo: 'ENERGIA ELÉTRICA (CPFL)',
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

const COMPROVACAO_RENDA_TESTEMUNHA: Array<{ id: TipoComprovacaoRenda; label: string }> = [
  { id: 'holerite', label: '3 últimos holerites' },
  { id: 'ctps', label: 'CTPS (foto, id., contratos e PIS)' },
  { id: 'irpf', label: 'IRPF (recibo e páginas)' },
  { id: 'fgts', label: 'Extrato do FGTS' },
  { id: 'renda_informal', label: 'Renda informal (6 extratos c/c)' }
];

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
  onChangeContrato
}) => {
  const { showToast } = useToast();
  const checklist = contrato.checklistAbertura;

  const tiposAtivos: TipoGarantiaPermitida[] = obterTiposGarantiaAtivos(checklist);
  if (tiposAtivos.length === 0) {
    tiposAtivos.push('caucao');
  }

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

    if (proxima.length === 0) {
      showToast('Selecione pelo menos 1 tipo de garantidor.', 'error');
      return;
    }

    const detalhesAtuais = checklist.garantidoresDetalhes || {};
    const novosDetalhes = { ...detalhesAtuais };
    if (!jaAtivo && !novosDetalhes[id]) {
      novosDetalhes[id] = {
        quem: id === 'manoel_jeronimo' ? 'Manoel Jerônimo Imóveis' : '',
        valor: id === 'caucao' ? contrato.valores.caucaoValor || 0 : undefined,
        cpf: '',
        telefone: '',
        matriculaOuReferencia: '',
        conferido: false,
        obs: ''
      };
    }

    const todosConferidos = proxima.every((t) => novosDetalhes[t]?.conferido);

    atualizarChecklist({
      tipoGarantidor: proxima[0],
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
      {/* 4. CHECKLIST INFORMAÇÃO DO GARANTIDOR */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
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
            {tiposAtivos.length} selecionada(s)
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
                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                    {op.titulo}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {op.exigeCamposFiador && (
                      <>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(det.possuiConjuge || det.estadoCivil === 'casado' || det.conjuge)}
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
                              det.possuiConjuge || det.estadoCivil === 'casado' || det.conjuge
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
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="0,00"
                        value={valorExibido}
                        onChange={(e) =>
                          atualizarDetalheGarantia(op.id, {
                            valor: e.target.value === '' ? undefined : Number(e.target.value)
                          })
                        }
                        className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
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
                            const casado = ec === 'casado';
                            atualizarDetalheGarantia(op.id, {
                              estadoCivil: ec,
                              possuiConjuge: casado ? true : det.possuiConjuge,
                              conjuge:
                                casado && !det.conjuge
                                  ? { nome: '', cpf: '', mesmoEnderecoTitular: true }
                                  : det.conjuge
                            });
                          }}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        >
                          <option value="solteiro">Solteiro(a)</option>
                          <option value="casado">Casado(a)</option>
                          <option value="divorciado">Divorciado(a)</option>
                          <option value="viuvo">Viúvo(a)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          Renda Estimada (R$)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="0,00"
                          value={det.rendaEstimada ?? ''}
                          onChange={(e) =>
                            atualizarDetalheGarantia(op.id, {
                              rendaEstimada: e.target.value === '' ? undefined : Number(e.target.value)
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
                          maxLength={12}
                          placeholder="00.000.000-0"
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

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                          End. Fixo
                        </label>
                        <input
                          type="text"
                          placeholder="Rua, nº, complemento"
                          value={det.endereco || ''}
                          onChange={(e) => atualizarDetalheGarantia(op.id, { endereco: e.target.value })}
                          className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                      <div>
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
                      <div className="grid grid-cols-2 gap-2">
                        <div>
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
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                            CEP
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={9}
                            placeholder="00000-000"
                            value={det.cep || ''}
                            onChange={(e) => atualizarDetalheGarantia(op.id, { cep: maskCep(e.target.value) })}
                            className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Cônjuge do Fiador (controlado por flag / estado civil casado) */}
                    {(det.possuiConjuge || det.estadoCivil === 'casado' || det.conjuge) && (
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
                            maxLength={12}
                            placeholder="RG do Cônjuge"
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
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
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
                            <input
                              type="text"
                              maxLength={9}
                              placeholder="CEP"
                              value={det.conjuge?.cep || ''}
                              onChange={(e) => {
                                const atualConj: ConjugeDados = det.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: false };
                                atualizarDetalheGarantia(op.id, {
                                  conjuge: { ...atualConj, cep: maskCep(e.target.value) }
                                });
                              }}
                              className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Imóvel como Garantia */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                        Imóvel como Garantia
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
                    </div>

                    {/* Cópias dos Documentos & Comprovações de Renda do Fiador */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                        Cópias dos Documentos & Comprovações (Fiador)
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

        {/* Nota Promissória (condicional: quando existe Fiador ou Garantidor é Manoel Jerônimo) */}
        {precisaNotaPromissoria && (
          <div
            data-testid="secao-nota-promissoria"
            className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-amber-300/80 dark:border-amber-800/70 space-y-3 animate-fade-in"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Nota Promissória
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Utilizada quando existe Fiador ou o garantidor é a Manoel Jerônimo.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(checklist.notaPromissoriaPreenchida)}
                    onChange={(e) => atualizarChecklist({ notaPromissoriaPreenchida: e.target.checked })}
                    className="rounded text-amber-600 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Nota Promissória Preenchida
                  </span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(checklist.notaPromissoriaAssinada)}
                    onChange={(e) => atualizarChecklist({ notaPromissoriaAssinada: e.target.checked })}
                    className="rounded text-emerald-600 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Nota Promissória Assinada
                  </span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Valor da Nota Promissória (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0,00"
                  value={checklist.notaPromissoriaValor ?? ''}
                  onChange={(e) =>
                    atualizarChecklist({
                      notaPromissoriaValor: e.target.value === '' ? undefined : Number(e.target.value)
                    })
                  }
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Quantidade / Vencimento
                </label>
                <input
                  type="text"
                  placeholder="Ex: 1x à vista ou 12 parcelas (venc. dia 10)"
                  value={checklist.notaPromissoriaQtdVencimento || ''}
                  onChange={(e) => atualizarChecklist({ notaPromissoriaQtdVencimento: e.target.value })}
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Observação (Nota Promissória)
              </label>
              <textarea
                rows={2}
                placeholder="Observações sobre emissão, assinaturas ou guarda da nota promissória..."
                value={checklist.notaPromissoriaObs || ''}
                onChange={(e) => atualizarChecklist({ notaPromissoriaObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 5. INFORMAÇÕES DA SEGURADORA (CONDICIONAL: SOMENTE QUANDO SEGURO FIANÇA SELECIONADO) */}
      {temSeguroFianca && (
        <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-fade-in">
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
                <span>Cotação / Dados conferidos</span>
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
                  Nº da Apólice / Proposta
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
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0,00"
                  value={checklist.seguroIncendioValor || ''}
                  onChange={(e) => atualizarChecklist({ seguroIncendioValor: Number(e.target.value) || 0 })}
                  className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Forma / Parcelas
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
                Obs (Seguradora)
              </label>
              <input
                type="text"
                placeholder="Observações da apólice / cobertura..."
                value={checklist.seguroIncendioObs}
                onChange={(e) => atualizarChecklist({ seguroIncendioObs: e.target.value })}
                className="w-full p-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>
        </div>
      )}

      {/* CHECKLIST ÁGUA E LUZ */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Droplet className="w-5 h-5 text-sky-500" />
          <Zap className="w-5 h-5 text-amber-500" />
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              {5 + offsetTopic}. Água e Luz (Sabesp & CPFL)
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
                className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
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
                    Obs
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Observações / número de protocolo..."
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
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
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
              Laudo concluído / assinado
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
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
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
              const atualizarTest = (patch: Partial<Testemunha>) => {
                const t = [...contrato.testemunhas];
                t[idx] = { ...(t[idx] || { nome: '', cpf: '', email: '' }), ...patch };
                onChangeContrato({ ...contrato, testemunhas: t });
              };
              const ec = test?.estadoCivil || 'solteiro';

              return (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                      {idx + 1}ª Testemunha
                    </span>
                    <select
                      aria-label={`Estado civil da ${idx + 1}ª testemunha`}
                      value={ec}
                      onChange={(e) =>
                        atualizarTest({ estadoCivil: e.target.value as NonNullable<Testemunha['estadoCivil']> })
                      }
                      className="text-[11px] p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                    >
                      <option value="solteiro">Solteiro(a)</option>
                      <option value="casado">Casado(a)</option>
                      <option value="divorciado">Divorciado(a)</option>
                      <option value="viuvo">Viúvo(a)</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    placeholder={`Nome completo da ${idx + 1}ª testemunha`}
                    value={test?.nome || ''}
                    onChange={(e) => atualizarTest({ nome: e.target.value })}
                    className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />

                  <div className="grid grid-cols-2 gap-2">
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
                  </div>

                  {/* Cópias obrigatórias da testemunha */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px]">
                    <span className="font-bold text-slate-600 dark:text-slate-400 block">
                      Documentos, Estado Civil & Renda:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(test?.docRgCpfCnh)}
                          onChange={(e) => atualizarTest({ docRgCpfCnh: e.target.checked })}
                          className="rounded text-rose-600"
                        />
                        <span>RG/CPF ou CNH</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(test?.comprovanteEndereco)}
                          onChange={(e) => atualizarTest({ comprovanteEndereco: e.target.checked })}
                          className="rounded text-rose-600"
                        />
                        <span>Comp. End. Atualizado</span>
                      </label>
                    </div>

                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(test?.certidaoEstadoCivil)}
                        onChange={(e) => atualizarTest({ certidaoEstadoCivil: e.target.checked })}
                        className="rounded text-rose-600"
                      />
                      <span>{CERTIDAO_ESTADO_CIVIL[ec]}</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(test?.comprovacaoRendaConferida)}
                          onChange={(e) => atualizarTest({ comprovacaoRendaConferida: e.target.checked })}
                          className="rounded text-rose-600"
                        />
                        <span>Renda:</span>
                      </label>
                      <select
                        aria-label={`Comprovação de renda da ${idx + 1}ª testemunha`}
                        value={test?.comprovacaoRendaTipo || 'holerite'}
                        onChange={(e) =>
                          atualizarTest({ comprovacaoRendaTipo: e.target.value as TipoComprovacaoRenda })
                        }
                        className="flex-1 min-w-[160px] text-[11px] p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        {COMPROVACAO_RENDA_TESTEMUNHA.map((opRenda) => (
                          <option key={opRenda.id} value={opRenda.id}>
                            {opRenda.label}
                          </option>
                        ))}
                      </select>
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
              Assinaturas (Locador, Locatário, Fiador e Testemunhas)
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
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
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
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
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
