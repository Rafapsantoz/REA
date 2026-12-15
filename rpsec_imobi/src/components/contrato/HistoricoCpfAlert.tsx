import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSearch, Loader2 } from 'lucide-react';
import { ContratoLocacaoCompleto } from '../../types';
import {
  buscarHistoricoEncerramentoPorCpf,
  HistoricoCpfEncerrado
} from '../../services/imobiRepository';

interface HistoricoCpfAlertProps {
  cpf?: string;
  contratosLocais?: ContratoLocacaoCompleto[];
}

export const HistoricoCpfAlert: React.FC<HistoricoCpfAlertProps> = ({
  cpf = '',
  contratosLocais = []
}) => {
  const [buscando, setBuscando] = useState(false);
  const [ultimoCpfConsultado, setUltimoCpfConsultado] = useState('');
  const [resultados, setResultados] = useState<HistoricoCpfEncerrado[]>([]);

  const cpfDigitos = cpf.replace(/\D/g, '');

  useEffect(() => {
    if (cpfDigitos.length !== 11) {
      setBuscando(false);
      setResultados([]);
      setUltimoCpfConsultado('');
      return;
    }

    let cancelado = false;
    setBuscando(true);

    const timer = window.setTimeout(async () => {
      try {
        const encontrados = await buscarHistoricoEncerramentoPorCpf(cpfDigitos, contratosLocais);
        if (!cancelado) {
          setResultados(encontrados);
          setUltimoCpfConsultado(cpfDigitos);
        }
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 250);

    return () => {
      cancelado = true;
      window.clearTimeout(timer);
    };
  }, [cpfDigitos, contratosLocais]);

  if (cpfDigitos.length !== 11) return null;

  if (buscando) {
    return (
      <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B91C1C]" />
        <span>Consultando contratos encerrados para este CPF no banco de dados...</span>
      </div>
    );
  }

  if (ultimoCpfConsultado !== cpfDigitos) return null;

  if (resultados.length === 0) {
    return (
      <div className="px-3 py-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center gap-2 text-[11px] text-emerald-800 dark:text-emerald-300">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Nenhum contrato encerrado anterior encontrado para este CPF.</span>
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2 animate-fade-in">
      <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>
          Histórico encontrado: CPF possui {resultados.length} {resultados.length === 1 ? 'contrato encerrado' : 'contratos encerrados'} no sistema
        </span>
      </div>

      <div className="space-y-2">
        {resultados.map((reg) => (
          <div
            key={reg.contratoId}
            className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/70 text-xs space-y-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FileSearch className="w-3.5 h-3.5 text-amber-600" />
                Contrato Nº {reg.numeroOrdem} — {reg.imovelEndereco}
                {reg.imovelCidade ? ` (${reg.imovelCidade})` : ''}
              </span>
              {reg.dataSaida && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Saída: {reg.dataSaida}
                </span>
              )}
            </div>

            <div className="text-slate-700 dark:text-slate-200 bg-amber-50/60 dark:bg-amber-950/20 p-2 rounded border border-amber-100 dark:border-amber-900/40">
              <strong className="text-amber-900 dark:text-amber-300">Observação de saída:</strong>{' '}
              {reg.obsSaida ? (
                <span>{reg.obsSaida}</span>
              ) : (
                <span className="italic text-slate-500">Nenhuma observação de saída registrada.</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
