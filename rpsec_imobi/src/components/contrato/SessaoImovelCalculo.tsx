import React, { useState } from 'react';
import { Building2, Calculator, Calendar, MapPin } from 'lucide-react';
import { ContratoLocacaoCompleto } from '../../types';
import { calcularComposicaoAluguel } from '../../utils/comissoes';
import { buscarEnderecoPorCep } from '../../utils/cep';
import { maskCep, maskData } from '../../utils/masks';
import { useToast } from '../Toast';
import { MoedaInput } from '../MoedaInput';

interface SessaoImovelCalculoProps {
  contrato: ContratoLocacaoCompleto;
  onChangeContrato: (atualizado: ContratoLocacaoCompleto) => void;
}

export const SessaoImovelCalculo: React.FC<SessaoImovelCalculoProps> = ({
  contrato,
  onChangeContrato
}) => {
  const { showToast } = useToast();
  const [buscandoCep, setBuscandoCep] = useState(false);
  const resumo = calcularComposicaoAluguel(contrato.valores, contrato.checklistAbertura);

  const atualizarValores = (patch: Partial<ContratoLocacaoCompleto['valores']>) => {
    onChangeContrato({
      ...contrato,
      valores: { ...contrato.valores, ...patch }
    });
  };

  const handleCepImovel = async (cepValor: string) => {
    const masked = maskCep(cepValor);
    onChangeContrato({ ...contrato, imovelCep: masked });
    const limpo = masked.replace(/\D/g, '');
    if (limpo.length === 8) {
      setBuscandoCep(true);
      const end = await buscarEnderecoPorCep(limpo);
      setBuscandoCep(false);
      if (end) {
        onChangeContrato({
          ...contrato,
          imovelCep: masked,
          imovelEndereco: end.logradouro || contrato.imovelEndereco,
          imovelBairro: end.bairro || contrato.imovelBairro,
          imovelCidade: end.cidade || contrato.imovelCidade
        });
        showToast('Endereço do imóvel preenchido via CEP!', 'success');
      } else {
        showToast('CEP não encontrado. Preencha manualmente.', 'info');
      }
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Imóvel e dados de cálculo do aluguel
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Edite livremente os dados iniciais e taxas (% sempre calculadas sobre o valor do aluguel mensal base)
            </p>
          </div>
        </div>
      </div>

      {/* Dados do Imóvel & Vigência */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          Localização e vigência
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-2">
            <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              <MapPin className="w-3 h-3 text-rose-500" />
              <span>CEP</span>
              {buscandoCep && <span className="text-emerald-600">...</span>}
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={9}
              placeholder="00000-000"
              value={contrato.imovelCep || ''}
              onChange={(e) => handleCepImovel(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Endereço do Imóvel
            </label>
            <input
              type="text"
              value={contrato.imovelEndereco}
              onChange={(e) => onChangeContrato({ ...contrato, imovelEndereco: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Nº
            </label>
            <input
              type="text"
              placeholder="Nº"
              value={contrato.imovelNumero || ''}
              onChange={(e) => onChangeContrato({ ...contrato, imovelNumero: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Complemento
            </label>
            <input
              type="text"
              placeholder="Apto, casa, sala..."
              value={contrato.imovelComplemento || ''}
              onChange={(e) => onChangeContrato({ ...contrato, imovelComplemento: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Bairro</label>
            <input
              type="text"
              value={contrato.imovelBairro}
              onChange={(e) => onChangeContrato({ ...contrato, imovelBairro: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Cidade</label>
            <input
              type="text"
              value={contrato.imovelCidade}
              onChange={(e) => onChangeContrato({ ...contrato, imovelCidade: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              <Calendar className="w-3 h-3 text-rose-500" />
              Início da locação
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="DD/MM/AAAA"
              value={contrato.vigencia.inicio}
              onChange={(e) =>
                onChangeContrato({
                  ...contrato,
                  vigencia: { ...contrato.vigencia, inicio: maskData(e.target.value) }
                })
              }
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Término previsto
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="DD/MM/AAAA"
              value={contrato.vigencia.fim}
              onChange={(e) =>
                onChangeContrato({
                  ...contrato,
                  vigencia: { ...contrato.vigencia, fim: maskData(e.target.value) }
                })
              }
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Dia vencimento
            </label>
            <input
              type="number"
              min={1}
              max={31}
              value={contrato.valores.vencimentoDia}
              onChange={(e) => atualizarValores({ vencimentoDia: Number(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Dia repasse
            </label>
            <input
              type="number"
              min={1}
              max={31}
              value={contrato.valores.repasseDia}
              onChange={(e) => atualizarValores({ repasseDia: Number(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
        </div>

        <label
          id="pendencia-fotos-imovel"
          className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
            contrato.checklistAbertura.fotosImovelSite
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-amber-50/60 dark:bg-amber-950/15 border-amber-200/80 dark:border-amber-800/40'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={Boolean(contrato.checklistAbertura.fotosImovelSite)}
              onChange={(e) =>
                onChangeContrato({
                  ...contrato,
                  checklistAbertura: {
                    ...contrato.checklistAbertura,
                    fotosImovelSite: e.target.checked
                  }
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">
                Fotos do imóvel (para o site)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                Marque quando as fotos do imóvel estiverem tiradas e salvas para futuras publicações.
              </span>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
              contrato.checklistAbertura.fotosImovelSite
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
            }`}
          >
            {contrato.checklistAbertura.fotosImovelSite ? 'Concluído' : 'Pendente'}
          </span>
        </label>
      </div>

      {/* Dados para Cálculo do Aluguel */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Dados do aluguel e composição para cálculo
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Todas as taxas (%) são calculadas sobre o valor base do aluguel
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-stretch">
          <div className="flex flex-col justify-between gap-1">
            <label className="min-h-[22px] flex items-center text-[10px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              Aluguel base (R$)
            </label>
            <MoedaInput
              value={contrato.valores.aluguel}
              onChangeValue={(val) => atualizarValores({ aluguel: val })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
            />
          </div>

          <div className="flex flex-col justify-between gap-1">
            <div className="min-h-[22px] flex items-center justify-between gap-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Valor condomínio (R$)
              </label>
              <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={contrato.valores.somarCondominio !== false}
                  onChange={(e) => atualizarValores({ somarCondominio: e.target.checked })}
                  className="rounded text-[#B91C1C] w-3.5 h-3.5"
                />
                <span>Somar</span>
              </label>
            </div>
            <MoedaInput
              value={contrato.valores.valorCondominio}
              onChangeValue={(val) => atualizarValores({ valorCondominio: val })}
              className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums ${
                contrato.valores.somarCondominio === false ? 'opacity-60' : ''
              }`}
            />
          </div>

          <div className="flex flex-col justify-between gap-1">
            <div className="min-h-[22px] flex items-center justify-between gap-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Valor IPTU (R$)
              </label>
              <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={contrato.valores.somarIptu !== false}
                  onChange={(e) => atualizarValores({ somarIptu: e.target.checked })}
                  className="rounded text-[#B91C1C] w-3.5 h-3.5"
                />
                <span>Somar</span>
              </label>
            </div>
            <MoedaInput
              value={contrato.valores.valorIptu}
              onChangeValue={(val) => atualizarValores({ valorIptu: val })}
              className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums ${
                contrato.valores.somarIptu === false ? 'opacity-60' : ''
              }`}
            />
          </div>

          <div className="flex flex-col justify-between gap-1">
            <div className="min-h-[22px] flex items-center justify-between gap-1">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Valor diversos (R$)
              </label>
              <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={contrato.valores.somarDiversos !== false}
                  onChange={(e) => atualizarValores({ somarDiversos: e.target.checked })}
                  className="rounded text-[#B91C1C] w-3.5 h-3.5"
                />
                <span>Somar</span>
              </label>
            </div>
            <MoedaInput
              value={contrato.valores.valorDiversos}
              onChangeValue={(val) => atualizarValores({ valorDiversos: val })}
              className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums ${
                contrato.valores.somarDiversos === false ? 'opacity-60' : ''
              }`}
            />
          </div>

          <div className="flex flex-col justify-between gap-1">
            <div className="min-h-[22px] flex items-center justify-between gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">Débito (R$)</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contrato.valores.somarDebito !== false}
                    onChange={(e) => atualizarValores({ somarDebito: e.target.checked })}
                    className="rounded text-[#B91C1C] w-3.5 h-3.5"
                  />
                  <span>Somar</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    atualizarValores({
                      tipoDebito: (contrato.valores.tipoDebito || 'acrescentar') === 'acrescentar' ? 'descontar' : 'acrescentar'
                    })
                  }
                  className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[9px] font-bold cursor-pointer whitespace-nowrap"
                >
                  {(contrato.valores.tipoDebito || 'acrescentar') === 'acrescentar' ? '+ Somar' : '- Abater'}
                </button>
              </div>
            </div>
            <MoedaInput
              value={contrato.valores.valorDebito}
              onChangeValue={(val) => atualizarValores({ valorDebito: val })}
              className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums ${
                contrato.valores.somarDebito === false ? 'opacity-60' : ''
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-1.5">
            <div className="min-h-[24px] flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap">Taxa de boleto</span>
                <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contrato.valores.somarTaxaBoleto !== false}
                    onChange={(e) => atualizarValores({ somarTaxaBoleto: e.target.checked })}
                    className="rounded text-[#B91C1C] w-3.5 h-3.5"
                  />
                  <span>Somar</span>
                </label>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                  = R$ {resumo.valorTaxaBoleto.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <div className="inline-flex rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5">
                  <button
                    type="button"
                    onClick={() => atualizarValores({ taxaBoletoTipo: 'porcentagem' })}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer ${
                      (contrato.valores.taxaBoletoTipo || 'porcentagem') === 'porcentagem'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() => atualizarValores({ taxaBoletoTipo: 'real' })}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer ${
                      contrato.valores.taxaBoletoTipo === 'real'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    R$
                  </button>
                </div>
              </div>
            </div>
            {contrato.valores.taxaBoletoTipo === 'real' ? (
              <MoedaInput
                value={contrato.valores.taxaBoletoValorFixo}
                onChangeValue={(val) => atualizarValores({ taxaBoletoValorFixo: val })}
                className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
              />
            ) : (
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                placeholder="0"
                value={contrato.valores.taxaBoletoPorcentagem ? contrato.valores.taxaBoletoPorcentagem : ''}
                onChange={(e) =>
                  atualizarValores({
                    taxaBoletoPorcentagem: e.target.value === '' ? 0 : Number(e.target.value)
                  })
                }
                className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-1.5">
            <div className="min-h-[24px] flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">Percentual 1° locação</span>
              <span className="text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                = R$ {resumo.valorPagamentoLocacao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              placeholder="Ex: 20"
              value={contrato.valores.taxaPrimeiraLocacaoPorcentagem ? contrato.valores.taxaPrimeiraLocacaoPorcentagem : ''}
              onChange={(e) => atualizarValores({ taxaPrimeiraLocacaoPorcentagem: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-1.5">
            <div className="min-h-[24px] flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">Taxa ADM (%)</span>
              <span className="text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                = R$ {resumo.valorTaxaAdm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              placeholder="10"
              value={contrato.valores.taxaAdmPorcentagem ? contrato.valores.taxaAdmPorcentagem : ''}
              onChange={(e) => atualizarValores({ taxaAdmPorcentagem: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
        </div>

        {/* Soma Total Calculada */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Total mensal (somente itens marcados)
              </span>
              {(resumo.valorGarantiasSomadasAluguel > 0 || resumo.valorSegurosCotadosSomados > 0) && (
                <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums block">
                  {resumo.valorGarantiasSomadasAluguel > 0 &&
                    `+R$ ${resumo.valorGarantiasSomadasAluguel.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} garantia `}
                  {resumo.valorSegurosCotadosSomados > 0 &&
                    `+R$ ${resumo.valorSegurosCotadosSomados.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} seguros mensais`}
                </span>
              )}
            </div>
            <span className="font-display text-base font-bold text-slate-900 dark:text-white tabular-nums shrink-0 ml-2">
              R$ {resumo.totalMensalRecorrente.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">
                Pagamento de locação — base para comissão
              </span>
              <span className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                Calculado somente sobre o aluguel base ({resumo.taxaPrimeiraLocacaoPct > 0 ? `${resumo.taxaPrimeiraLocacaoPct}%` : '100%'})
              </span>
            </div>
            <span className="font-display text-lg font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0 ml-2">
              R$ {resumo.baseCalculoComissao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
