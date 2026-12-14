import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  DollarSign,
  Droplet,
  FileWarning,
  Key,
  Lock,
  MessageSquare,
  ScrollText,
  Shield,
  Wrench,
  Zap
} from 'lucide-react';
import {
  ChecklistEncerramento,
  ContratoLocacaoCompleto,
  OrcamentoReparoItem,
  StatusBaixaSeguro,
  StatusBaixaUtilidade,
  StatusNotaPromissoriaEncerramento,
  StatusVistoriaSaida
} from '../../types';
import { brToIsoDate, isoToBrDate, maskData } from '../../utils/masks';
import { obterTiposGarantiaAtivos } from '../../utils/garantias';

interface CampoDataCalendarioProps {
  label?: string;
  value?: string;
  onChange: (novoValor: string) => void;
  disabled?: boolean;
}

export const CampoDataCalendario: React.FC<CampoDataCalendarioProps> = ({
  label,
  value = '',
  onChange,
  disabled = false
}) => {
  const isoValue = brToIsoDate(value);

  return (
    <div>
      {label && (
        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="numeric"
          maxLength={10}
          disabled={disabled}
          placeholder="DD/MM/AAAA"
          value={value}
          onChange={(e) => onChange(maskData(e.target.value))}
          className="w-full text-xs pl-2.5 pr-9 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums disabled:opacity-60"
        />
        <div
          title="Selecionar data no calendário"
          className="absolute right-1.5 w-7 h-7 rounded-md flex items-center justify-center text-slate-500 hover:text-[#B91C1C] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Calendar className="w-3.5 h-3.5 pointer-events-none" />
          <input
            type="date"
            aria-label={label ? `Calendário: ${label}` : 'Selecionar data'}
            disabled={disabled}
            value={isoValue}
            onChange={(e) => {
              const convertido = isoToBrDate(e.target.value);
              if (convertido) onChange(convertido);
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
        </div>
      </div>
    </div>
  );
};

function normalizarOrcamentos(lista?: OrcamentoReparoItem[]): OrcamentoReparoItem[] {
  const base: OrcamentoReparoItem[] = [1, 2, 3].map((id) => {
    const existente = lista?.find((item) => item.id === id);
    return (
      existente || {
        id,
        fornecedor: '',
        descricao: '',
        valor: 0,
        selecionado: false,
        concluido: false
      }
    );
  });
  return base;
}

interface SessaoEncerramentoProps {
  contrato: ContratoLocacaoCompleto;
  onChangeContrato: (atualizado: ContratoLocacaoCompleto) => void;
  progressoEncerramento: {
    total: number;
    concluidos: number;
    porcentagem: number;
    pendencias: string[];
    estaAptoParaEncerrar: boolean;
  };
  onConcluirEncerramento: () => void;
}

export const SessaoEncerramento: React.FC<SessaoEncerramentoProps> = ({
  contrato,
  onChangeContrato,
  progressoEncerramento,
  onConcluirEncerramento
}) => {
  const enc = contrato.checklistEncerramento;

  const atualizarEncerramento = (patch: Partial<ChecklistEncerramento>) => {
    onChangeContrato({
      ...contrato,
      checklistEncerramento: {
        ...enc,
        ...patch
      }
    });
  };

  const tiposGarantia = obterTiposGarantiaAtivos(contrato.checklistAbertura);
  const temCaucaoOuCapitalizacao =
    tiposGarantia.includes('caucao') || tiposGarantia.includes('capitalizacao');

  const statusVistoria: StatusVistoriaSaida = enc.vistoriaStatus || 'pendente';
  const exibeReparos = statusVistoria === 'reprovada' || Boolean(enc.orcamentoReparosNecessita);
  const orcamentos = normalizarOrcamentos(enc.orcamentosReparos);

  const atualizarOrcamentoItem = (id: number, patch: Partial<OrcamentoReparoItem>) => {
    const atualizados = orcamentos.map((item) => {
      if (patch.selecionado) {
        return item.id === id ? { ...item, ...patch, selecionado: true } : { ...item, selecionado: false };
      }
      return item.id === id ? { ...item, ...patch } : item;
    });
    const escolhido = atualizados.find((o) => o.selecionado);
    const novoValorReparo = escolhido ? escolhido.valor : atualizados.reduce((acc, o) => Math.max(acc, o.valor || 0), enc.orcamentoReparosValor || 0);
    atualizarEncerramento({
      orcamentosReparos: atualizados,
      orcamentoReparosValor: escolhido ? escolhido.valor : novoValorReparo,
      orcamentoReparosDescricao: escolhido?.descricao || enc.orcamentoReparosDescricao
    });
  };

  const statusAgua: StatusBaixaUtilidade =
    enc.baixaFaturaAguaStatus ||
    (enc.baixaFaturaAguaQuitada && enc.baixaFaturaAguaConcluida ? 'finalizado' : 'pendente');

  const statusEnergia: StatusBaixaUtilidade =
    enc.baixaFaturaCpflStatus ||
    (enc.baixaFaturaCpflQuitada && enc.baixaFaturaCpflConcluida ? 'finalizado' : 'pendente');

  const statusSeguroGarantidor: StatusBaixaSeguro =
    enc.baixaSeguroStatus || (enc.baixaSeguroGarantidor ? 'baixado' : 'pendente');

  const statusSeguroIncendio: StatusBaixaSeguro =
    enc.baixaSeguroIncendioStatus || (enc.baixaSeguroIncendio ? 'baixado' : 'pendente');

  const statusPromissoria: StatusNotaPromissoriaEncerramento =
    enc.notaPromissoriaStatus || (enc.baixaNotaPromissoria ? 'baixado' : 'em_aberto');

  const statusCaucao: 'pendente' | 'pago' | 'nao_aplicavel' =
    enc.reembolsoStatusPagamento ||
    (enc.reembolsoCaucaoPago ? 'pago' : temCaucaoOuCapitalizacao ? 'pendente' : 'nao_aplicavel');

  const valorGarantiaCaucao =
    Number(contrato.checklistAbertura.garantidoresDetalhes?.caucao?.valor || 0) ||
    Number(contrato.checklistAbertura.garantidoresDetalhes?.capitalizacao?.valor || 0);
  const valorCaucaoBase = Number(enc.reembolsoCaucaoValorInicial || 0) || valorGarantiaCaucao;
  const valorReparos = Number(enc.orcamentoReparosValor || 0);
  const saldoDevolver = Math.max(0, valorCaucaoBase - valorReparos);

  const handleToggleBoNaoHouve = (checked: boolean) => {
    if (checked) {
      atualizarEncerramento({
        boletimOcorrenciaNaoHouve: true,
        boletimOcorrenciaHouve: false,
        boletimOcorrenciaDataOk: true,
        boletimOcorrenciaStatusOk: true,
        boletimOcorrenciaObsOk: true,
        boletimOcorrenciaStatus: 'sem_ocorrencia',
        boletimOcorrenciaObs:
          enc.boletimOcorrenciaObs?.trim() || 'Não houve ocorrência (baixa geral marcada).'
      });
    } else {
      atualizarEncerramento({
        boletimOcorrenciaNaoHouve: false,
        boletimOcorrenciaDataOk: false,
        boletimOcorrenciaStatusOk: false,
        boletimOcorrenciaObsOk: false,
        boletimOcorrenciaStatus: 'pendente'
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner de Regra de Ouro */}
      <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-start gap-3 text-xs">
        <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-rose-800 dark:text-rose-200 block mb-0.5">
            Protocolo de Rescisão & Quitação de Saída (Regra de Ouro)
          </span>
          <span className="text-rose-700 dark:text-rose-300">
            O contrato só pode ser concluído com vistoria <strong>Aprovada</strong>, baixas de consumo/seguros/promissória conferidas e entrega de chaves assinada.
          </span>
        </div>
      </div>

      {/* 1. COMUNICADO & VISTORIA DO IMÓVEL */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-rose-500" />
            1. Comunicado de Saída & Entrega de Chaves
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              enc.comunicacaoFeita && enc.reciboEntregaChavesAssinado
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {enc.comunicacaoFeita && enc.reciboEntregaChavesAssinado ? 'Comunicado & Chaves OK' : 'Pendente'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={Boolean(enc.comunicacaoFeita)}
              onChange={(e) => atualizarEncerramento({ comunicacaoFeita: e.target.checked })}
              className="rounded text-rose-600 w-4 h-4"
            />
            <span>Feito o comunicado de saída</span>
          </label>
          <label className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={Boolean(enc.reciboEntregaChavesAssinado)}
              onChange={(e) => atualizarEncerramento({ reciboEntregaChavesAssinado: e.target.checked })}
              className="rounded text-rose-600 w-4 h-4"
            />
            <span>Recibo de entrega de chaves assinado</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <CampoDataCalendario
            label="Data solicitada (Aviso)"
            value={enc.comunicacaoDataSolicitada}
            onChange={(val) => atualizarEncerramento({ comunicacaoDataSolicitada: val })}
          />
          <CampoDataCalendario
            label="Data efetiva de saída"
            value={enc.comunicacaoDataSaida}
            onChange={(val) =>
              atualizarEncerramento({
                comunicacaoDataSaida: val,
                dataFinalLocacao: val || enc.dataFinalLocacao
              })
            }
          />
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
              Motivo da saída
            </label>
            <input
              type="text"
              placeholder="Ex: Mudança de cidade, compra própria"
              value={enc.comunicacaoMotivo}
              onChange={(e) => atualizarEncerramento({ comunicacaoMotivo: e.target.value })}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      </div>

      {/* 2. VISTORIA DO IMÓVEL + STATUS + ORÇAMENTO 1 A 3 */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-500" />
            2. Vistoria do Imóvel & Reparos
          </h3>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
              statusVistoria === 'aprovada'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : statusVistoria === 'reprovada'
                  ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {statusVistoria === 'aprovada' ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                Vistoria OK · Aprovada
              </>
            ) : statusVistoria === 'aprovado_com_ressalvas' ? (
              'Aprovado c/ ressalvas (aguardando aprovação final)'
            ) : statusVistoria === 'reprovada' ? (
              'Reprovada (reparos obrigatórios)'
            ) : (
              'Pendente (só fica OK quando Aprovada)'
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer font-bold">
              <input
                type="checkbox"
                checked={enc.vistoriaSaidaRealizada}
                onChange={(e) => atualizarEncerramento({ vistoriaSaidaRealizada: e.target.checked })}
                className="rounded text-indigo-600 w-4 h-4"
              />
              <span>Vistoria do Imóvel realizada</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={enc.vistoriaSaidaFotosDevolucao}
                onChange={(e) => atualizarEncerramento({ vistoriaSaidaFotosDevolucao: e.target.checked })}
                className="rounded text-indigo-600 w-4 h-4"
              />
              <span>Fotos de devolução anexadas</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={enc.vistoriaSaidaComparadoEntrada}
                onChange={(e) => atualizarEncerramento({ vistoriaSaidaComparadoEntrada: e.target.checked })}
                className="rounded text-indigo-600 w-4 h-4"
              />
              <span>Comparado com laudo de entrada</span>
            </label>
          </div>

          <CampoDataCalendario
            label="Data da vistoria de saída"
            value={enc.vistoriaSaidaData}
            onChange={(val) => atualizarEncerramento({ vistoriaSaidaData: val })}
          />

          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
              Status da Vistoria *
            </label>
            <select
              value={statusVistoria}
              onChange={(e) => {
                const novo = e.target.value as StatusVistoriaSaida;
                atualizarEncerramento({
                  vistoriaStatus: novo,
                  orcamentoReparosNecessita: novo === 'reprovada' ? true : enc.orcamentoReparosNecessita
                });
              }}
              className={`w-full text-xs p-2 rounded-lg border font-semibold ${
                statusVistoria === 'aprovada'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : statusVistoria === 'reprovada'
                    ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              <option value="pendente">Pendente</option>
              <option value="aprovada">Aprovada (OK)</option>
              <option value="aprovado_com_ressalvas">Aprovado com ressalvas</option>
              <option value="reprovada">Reprovada</option>
            </select>
            {statusVistoria !== 'aprovada' && (
              <span className="text-[10px] text-amber-700 dark:text-amber-400 block mt-1">
                Esta etapa só fica OK quando o status for <strong>Aprovada</strong>.
              </span>
            )}
          </div>
        </div>

        {/* Toggle manual caso não seja reprovada, ou aberto automaticamente se reprovada */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={exibeReparos}
              onChange={(e) => atualizarEncerramento({ orcamentoReparosNecessita: e.target.checked })}
              className="rounded text-indigo-600 w-4 h-4"
            />
            <span>Necessidade de reparo (abre checklist de orçamentos 1 a 3)</span>
          </label>

          {exibeReparos && (
            <label className="flex items-center gap-2 cursor-pointer font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
              <input
                type="checkbox"
                checked={Boolean(enc.reparosFeitos)}
                onChange={(e) =>
                  atualizarEncerramento({
                    reparosFeitos: e.target.checked,
                    orcamentoReparosAprovadoInquilino: e.target.checked
                  })
                }
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span>Reparos feitos</span>
            </label>
          )}
        </div>

        {exibeReparos && (
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-indigo-200 dark:border-indigo-900/60 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <Wrench className="w-4 h-4" />
                Checklist de Orçamentos (1 a 3) — Necessidade de Reparo
              </span>
              <span className="text-[11px] text-slate-500">Marque o orçamento concluído / aprovado</span>
            </div>

            <div className="space-y-2">
              {orcamentos.map((orc) => (
                <div
                  key={orc.id}
                  className={`grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border text-xs ${
                    orc.selecionado
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <label className="sm:col-span-2 flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(orc.concluido)}
                      onChange={(e) => atualizarOrcamentoItem(orc.id, { concluido: e.target.checked })}
                      className="rounded text-indigo-600 w-4 h-4"
                    />
                    <span>Orçamento {orc.id}</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Fornecedor / Prestador"
                    value={orc.fornecedor}
                    onChange={(e) => atualizarOrcamentoItem(orc.id, { fornecedor: e.target.value })}
                    className="sm:col-span-3 p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Descrição do reparo"
                    value={orc.descricao}
                    onChange={(e) => atualizarOrcamentoItem(orc.id, { descricao: e.target.value })}
                    className="sm:col-span-4 p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Valor R$"
                    value={orc.valor ? orc.valor : ''}
                    onChange={(e) =>
                      atualizarOrcamentoItem(orc.id, { valor: e.target.value === '' ? 0 : Number(e.target.value) })
                    }
                    className="sm:col-span-2 p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-right font-bold tabular-nums"
                  />
                  <label className="sm:col-span-1 flex items-center justify-end gap-1 cursor-pointer text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                    <input
                      type="radio"
                      name={`orcamento-escolhido-${contrato.id}`}
                      checked={Boolean(orc.selecionado)}
                      onChange={() => atualizarOrcamentoItem(orc.id, { selecionado: true })}
                    />
                    <span>Usar</span>
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
            Observações da vistoria
          </label>
          <input
            type="text"
            placeholder="Detalhes sobre chaves, pintura, estado geral do imóvel..."
            value={enc.vistoriaSaidaObs}
            onChange={(e) => atualizarEncerramento({ vistoriaSaidaObs: e.target.value })}
            className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>

      {/* 3. BAIXA DA FATURA DE ÁGUA OU ENERGIA */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Droplet className="w-5 h-5 text-sky-500" />
          <Zap className="w-5 h-5 text-amber-500" />
          3. Baixa da Fatura de Água e Energia
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Água / SABESP */}
          <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <span className="font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
              <Droplet className="w-4 h-4" />
              Água (SABESP)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CampoDataCalendario
                label="Data da solicitação"
                value={enc.baixaFaturaAguaDataSolicitacao || ''}
                onChange={(val) => atualizarEncerramento({ baixaFaturaAguaDataSolicitacao: val })}
              />
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Status
                </label>
                <select
                  value={statusAgua}
                  onChange={(e) => {
                    const novo = e.target.value as StatusBaixaUtilidade;
                    const concluido = novo === 'finalizado' || novo === 'nao_aplicavel';
                    atualizarEncerramento({
                      baixaFaturaAguaStatus: novo,
                      baixaFaturaAguaQuitada: concluido,
                      baixaFaturaAguaConcluida: concluido
                    });
                  }}
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <option value="pendente">Pendente</option>
                  <option value="solicitado">Solicitado</option>
                  <option value="finalizado">Finalizado / Baixado</option>
                  <option value="nao_aplicavel">Não aplicável</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Observação (Água)
              </label>
              <textarea
                rows={2}
                placeholder="Leitura final, protocolo SABESP, pendências..."
                value={enc.baixaFaturaAguaObs || ''}
                onChange={(e) => atualizarEncerramento({ baixaFaturaAguaObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          {/* Energia / CPFL */}
          <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <span className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <Zap className="w-4 h-4" />
              Energia (CPFL)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CampoDataCalendario
                label="Data da solicitação"
                value={enc.baixaFaturaCpflDataSolicitacao || ''}
                onChange={(val) => atualizarEncerramento({ baixaFaturaCpflDataSolicitacao: val })}
              />
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Status
                </label>
                <select
                  value={statusEnergia}
                  onChange={(e) => {
                    const novo = e.target.value as StatusBaixaUtilidade;
                    const concluido = novo === 'finalizado' || novo === 'nao_aplicavel';
                    atualizarEncerramento({
                      baixaFaturaCpflStatus: novo,
                      baixaFaturaCpflQuitada: concluido,
                      baixaFaturaCpflConcluida: concluido
                    });
                  }}
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <option value="pendente">Pendente</option>
                  <option value="solicitado">Solicitado</option>
                  <option value="finalizado">Finalizado / Baixado</option>
                  <option value="nao_aplicavel">Não aplicável</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Observação (Energia)
              </label>
              <textarea
                rows={2}
                placeholder="Leitura kWh final, protocolo CPFL, pendências..."
                value={enc.baixaFaturaCpflObs || ''}
                onChange={(e) => atualizarEncerramento({ baixaFaturaCpflObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. BOLETIM DE OCORRÊNCIA */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <FileWarning className="w-5 h-5 text-orange-500" />
            4. Boletim de Ocorrência
          </h3>

          <label className="flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <input
              type="checkbox"
              checked={Boolean(enc.boletimOcorrenciaNaoHouve)}
              onChange={(e) => handleToggleBoNaoHouve(e.target.checked)}
              className="rounded text-emerald-600 w-4 h-4"
            />
            <span>Não houve ocorrência (Baixa geral)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          {/* 1. Data de abertura */}
          <div className="space-y-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(enc.boletimOcorrenciaDataOk)}
                onChange={(e) => atualizarEncerramento({ boletimOcorrenciaDataOk: e.target.checked })}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span>Data de abertura</span>
            </label>
            <CampoDataCalendario
              value={enc.boletimOcorrenciaData || ''}
              onChange={(val) =>
                atualizarEncerramento({
                  boletimOcorrenciaData: val,
                  boletimOcorrenciaDataOk: val.length === 10 ? true : enc.boletimOcorrenciaDataOk
                })
              }
            />
          </div>

          {/* 2. Status */}
          <div className="space-y-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(enc.boletimOcorrenciaStatusOk)}
                onChange={(e) => atualizarEncerramento({ boletimOcorrenciaStatusOk: e.target.checked })}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span>Status</span>
            </label>
            <select
              value={enc.boletimOcorrenciaStatus || 'pendente'}
              onChange={(e) => {
                const novo = e.target.value as ChecklistEncerramento['boletimOcorrenciaStatus'];
                atualizarEncerramento({
                  boletimOcorrenciaStatus: novo,
                  boletimOcorrenciaStatusOk:
                    novo === 'sem_ocorrencia' || novo === 'finalizado' ? true : enc.boletimOcorrenciaStatusOk
                });
              }}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
            >
              <option value="pendente">Pendente</option>
              <option value="em_andamento">Em andamento</option>
              <option value="sem_ocorrencia">Sem ocorrência / Baixado</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </div>

          {/* 3. Obs */}
          <div className="space-y-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(enc.boletimOcorrenciaObsOk)}
                onChange={(e) => atualizarEncerramento({ boletimOcorrenciaObsOk: e.target.checked })}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span>Obs (Observação)</span>
            </label>
            <input
              type="text"
              placeholder="Nº B.O. ou observação da ocorrência"
              value={enc.boletimOcorrenciaObs || ''}
              onChange={(e) => atualizarEncerramento({ boletimOcorrenciaObs: e.target.value })}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      </div>

      {/* 5. BAIXA NO SEGURO (SEGURADORA E SEGURO INCÊNDIO) */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          5. Baixa no Seguro (Seguradora e Seguro Incêndio)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Seguradora */}
          <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <span className="font-bold text-blue-700 dark:text-blue-400 block">
              Seguradora (Garantidor)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CampoDataCalendario
                label="Data do contato"
                value={enc.baixaSeguroDataContato || ''}
                onChange={(val) => atualizarEncerramento({ baixaSeguroDataContato: val })}
              />
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Status da baixa
                </label>
                <select
                  value={statusSeguroGarantidor}
                  onChange={(e) => {
                    const novo = e.target.value as StatusBaixaSeguro;
                    atualizarEncerramento({
                      baixaSeguroStatus: novo,
                      baixaSeguroGarantidor: novo === 'baixado' || novo === 'nao_aplicavel'
                    });
                  }}
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <option value="pendente">Pendente</option>
                  <option value="em_andamento">Em andamento</option>
                  <option value="baixado">Baixado / Cancelado</option>
                  <option value="nao_aplicavel">Não aplicável</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Observação (Seguradora)
              </label>
              <textarea
                rows={2}
                placeholder="Protocolo de cancelamento, atendente, retorno..."
                value={enc.baixaSeguroObs || ''}
                onChange={(e) => atualizarEncerramento({ baixaSeguroObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          {/* Seguro Incêndio */}
          <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <span className="font-bold text-orange-700 dark:text-orange-400 block">
              Seguro Incêndio
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CampoDataCalendario
                label="Data do contato"
                value={enc.baixaSeguroIncendioDataContato || ''}
                onChange={(val) => atualizarEncerramento({ baixaSeguroIncendioDataContato: val })}
              />
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Status da baixa
                </label>
                <select
                  value={statusSeguroIncendio}
                  onChange={(e) => {
                    const novo = e.target.value as StatusBaixaSeguro;
                    atualizarEncerramento({
                      baixaSeguroIncendioStatus: novo,
                      baixaSeguroIncendio: novo === 'baixado' || novo === 'nao_aplicavel'
                    });
                  }}
                  className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <option value="pendente">Pendente</option>
                  <option value="em_andamento">Em andamento</option>
                  <option value="baixado">Baixado / Cancelado</option>
                  <option value="nao_aplicavel">Não aplicável</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Observação (Seguro Incêndio)
              </label>
              <textarea
                rows={2}
                placeholder="Apólice cancelada, protocolo, observações..."
                value={enc.baixaSeguroIncendioObs || ''}
                onChange={(e) => atualizarEncerramento({ baixaSeguroIncendioObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 6. NOTA PROMISSÓRIA */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-violet-600" />
            6. Nota Promissória
          </h3>

          <label className="flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(enc.naoHouvePromissoria)}
              onChange={(e) =>
                atualizarEncerramento({
                  naoHouvePromissoria: e.target.checked,
                  baixaNotaPromissoria: e.target.checked
                })
              }
              className="rounded text-violet-600 w-4 h-4"
            />
            <span>Não houve promissória</span>
          </label>
        </div>

        {!enc.naoHouvePromissoria && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs animate-fade-in">
            <CampoDataCalendario
              label="Data da baixa"
              value={enc.notaPromissoriaDataBaixa || ''}
              onChange={(val) => atualizarEncerramento({ notaPromissoriaDataBaixa: val })}
            />
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Status da Nota Promissória
              </label>
              <select
                value={statusPromissoria}
                onChange={(e) => {
                  const novo = e.target.value as StatusNotaPromissoriaEncerramento;
                  atualizarEncerramento({
                    notaPromissoriaStatus: novo,
                    baixaNotaPromissoria: novo === 'baixado' || novo === 'nota_protestada'
                  });
                }}
                className={`w-full text-xs p-2 rounded-lg border font-semibold ${
                  statusPromissoria === 'nota_protestada'
                    ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                    : statusPromissoria === 'baixado'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                }`}
              >
                <option value="em_aberto">Em aberto</option>
                <option value="baixado">Baixado</option>
                <option value="nota_protestada">Nota protestada</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Observação (Promissória)
              </label>
              <input
                type="text"
                placeholder="Recibo de devolução, cartório, motivo protesto..."
                value={enc.notaPromissoriaObs || ''}
                onChange={(e) => atualizarEncerramento({ notaPromissoriaObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>
        )}
      </div>

      {/* 7. CAUÇÃO / CAPITALIZAÇÃO & BAIXA NO SISTEMA */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            7. Em Caso de Caução / Capitalização & Baixa no Sistema
          </h3>
          {temCaucaoOuCapitalizacao && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              Garantia: {tiposGarantia.includes('caucao') ? 'Caução' : 'Título de Capitalização'}
            </span>
          )}
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950">
              <span className="text-slate-500 block text-[10px]">Caução / Capitalização Inicial (R$):</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={valorCaucaoBase ? valorCaucaoBase : ''}
                placeholder="0,00"
                onChange={(e) => {
                  const val = e.target.value === '' ? 0 : Number(e.target.value);
                  atualizarEncerramento({
                    reembolsoCaucaoValorInicial: val,
                    reembolsoCaucaoValorDevolvido: Math.max(0, val - valorReparos)
                  });
                }}
                className="mt-1 w-full text-center font-bold text-slate-800 dark:text-slate-200 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded p-1 tabular-nums"
              />
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 flex flex-col justify-center">
              <span className="text-slate-500 block text-[10px]">(-) Reparos:</span>
              <span className="font-bold text-red-500 text-sm tabular-nums mt-1">
                R$ {valorReparos.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 flex flex-col justify-center">
              <span className="text-slate-500 block text-[10px]">Saldo a Devolver:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm tabular-nums mt-1">
                R$ {saldoDevolver.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <CampoDataCalendario
              label="Data do reembolso"
              value={enc.reembolsoData || ''}
              onChange={(val) => atualizarEncerramento({ reembolsoData: val })}
              disabled={statusCaucao === 'nao_aplicavel'}
            />
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Status do pagamento
              </label>
              <select
                value={statusCaucao}
                onChange={(e) => {
                  const novo = e.target.value as 'pendente' | 'pago' | 'nao_aplicavel';
                  atualizarEncerramento({
                    reembolsoStatusPagamento: novo,
                    reembolsoCaucaoPago: novo === 'pago',
                    reembolsoCaucaoTermoAssinado: novo === 'pago'
                  });
                }}
                className={`w-full text-xs p-2 rounded-lg border font-semibold ${
                  statusCaucao === 'pago'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                }`}
              >
                <option value="pendente">Pendente</option>
                <option value="pago">Pago</option>
                <option value="nao_aplicavel">Não aplicável (sem caução)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Observação (Reembolso)
              </label>
              <input
                type="text"
                placeholder="PIX destino, desconto combinado, termo assinado..."
                value={enc.reembolsoCaucaoObs || ''}
                onChange={(e) => atualizarEncerramento({ reembolsoCaucaoObs: e.target.value })}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enc.baixaNoPrograma}
                onChange={(e) => atualizarEncerramento({ baixaNoPrograma: e.target.checked })}
                className="rounded text-emerald-600 w-4 h-4"
              />
              <span>Baixa Geral no Sistema Financeiro</span>
            </label>
          </div>
        </div>
      </div>

      {/* 8. OBSERVAÇÃO DE SAÍDA (GERAL) */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-amber-500" />
          8. Observação de Saída (Consideração Geral)
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Registro geral sobre o encerramento e histórico do locatário. Será exibido automaticamente ao digitar o mesmo CPF na abertura de um futuro contrato.
        </p>
        <textarea
          rows={3}
          placeholder="Descreva considerações importantes da saída (pontualidade, conservação do imóvel, pendências ou recomendações)..."
          value={enc.obsSaida}
          onChange={(e) => atualizarEncerramento({ obsSaida: e.target.value })}
          className="w-full text-xs p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
        />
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
                ? `Todas as ${progressoEncerramento.total} etapas de vistoria, rescisão, consumo, seguros e quitação foram cumpridas.`
                : `Ainda faltam ${progressoEncerramento.total - progressoEncerramento.concluidos} etapas obrigatórias do checklist para permitir o encerramento.`}
          </p>
          {!progressoEncerramento.estaAptoParaEncerrar && progressoEncerramento.pendencias.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {progressoEncerramento.pendencias.slice(0, 4).map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100/80 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-[10px] font-semibold"
                >
                  <AlertTriangle className="w-3 h-3" />
                  {p}
                </span>
              ))}
              {progressoEncerramento.pendencias.length > 4 && (
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 self-center">
                  +{progressoEncerramento.pendencias.length - 4} pendente(s)
                </span>
              )}
            </div>
          )}
        </div>

        {contrato.status !== 'encerrado' && (
          <button
            type="button"
            onClick={onConcluirEncerramento}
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
  );
};
