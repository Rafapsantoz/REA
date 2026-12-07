import React from 'react';
import { Building2, Calculator, Calendar } from 'lucide-react';
import { ContratoLocacaoCompleto } from '../../types';
import { calcularComposicaoAluguel } from '../../utils/comissoes';
import { maskData } from '../../utils/masks';

interface SessaoImovelCalculoProps {
  contrato: ContratoLocacaoCompleto;
  onChangeContrato: (atualizado: ContratoLocacaoCompleto) => void;
}

export const SessaoImovelCalculo: React.FC<SessaoImovelCalculoProps> = ({
  contrato,
  onChangeContrato
}) => {
  const resumo = calcularComposicaoAluguel(contrato.valores);

  const atualizarValores = (patch: Partial<ContratoLocacaoCompleto['valores']>) => {
    onChangeContrato({
      ...contrato,
      valores: { ...contrato.valores, ...patch }
    });
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              3. Imóvel & Dados de Cálculo do Aluguel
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
          Localização & Vigência
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="sm:col-span-2">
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
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Bairro</label>
            <input
              type="text"
              value={contrato.imovelBairro}
              onChange={(e) => onChangeContrato({ ...contrato, imovelBairro: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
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
      </div>

      {/* Dados para Cálculo do Aluguel */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
            Dados do Aluguel & Composição para Cálculo
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Todas as taxas (%) são calculadas sobre o valor base do aluguel
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-0.5">
              Valor do imóvel / Aluguel base (R$)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="0,00"
              value={contrato.valores.aluguel ? contrato.valores.aluguel : ''}
              onChange={(e) => atualizarValores({ aluguel: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Valor condomínio (R$)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="0,00"
              value={contrato.valores.valorCondominio ? contrato.valores.valorCondominio : ''}
              onChange={(e) => atualizarValores({ valorCondominio: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Valor IPTU (R$)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="0,00"
              value={contrato.valores.valorIptu ? contrato.valores.valorIptu : ''}
              onChange={(e) => atualizarValores({ valorIptu: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              Valor diversos (R$)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="0,00"
              value={contrato.valores.valorDiversos ? contrato.valores.valorDiversos : ''}
              onChange={(e) => atualizarValores({ valorDiversos: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span>Taxa de boleto (%)</span>
              <span className="text-slate-700 dark:text-slate-200 tabular-nums">
                = R$ {resumo.valorTaxaBoleto.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              placeholder="0"
              value={contrato.valores.taxaBoletoPorcentagem ? contrato.valores.taxaBoletoPorcentagem : ''}
              onChange={(e) => atualizarValores({ taxaBoletoPorcentagem: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span>Taxa 1ª locação (%)</span>
              <span className="text-slate-700 dark:text-slate-200 tabular-nums">
                = R$ {resumo.valorTaxaPrimeiraLocacao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              placeholder="0"
              value={contrato.valores.taxaPrimeiraLocacaoPorcentagem ? contrato.valores.taxaPrimeiraLocacaoPorcentagem : ''}
              onChange={(e) => atualizarValores({ taxaPrimeiraLocacaoPorcentagem: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span>Taxa ADM (%)</span>
              <span className="text-slate-700 dark:text-slate-200 tabular-nums">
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
                Encargos mensais (Aluguel + Cond. + IPTU + Diversos + Taxa boleto)
              </span>
            </div>
            <span className="font-display text-base font-bold text-slate-900 dark:text-white tabular-nums shrink-0 ml-2">
              R$ {resumo.totalMensalRecorrente.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">
                Valor Total (soma de todos os valores + taxas)
              </span>
            </div>
            <span className="font-display text-lg font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0 ml-2">
              R$ {resumo.somaTodosValores.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
