import React, { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Lock,
  Minus,
  Plus,
  Printer,
  Trash2,
  Unlock,
  Users,
  Wallet
} from 'lucide-react';
import {
  ComissaoFechamentoMensal,
  ComissaoMovimento,
  ContratoLocacaoCompleto,
  Corretor,
  DadosImobiliaria,
  StatusMovimentoComissao,
  TipoMovimentoComissao
} from '../types';
import { isMembroElegivelContrato } from '../mockCorretores';
import { brToIsoDate, isoToBrDate, maskData } from '../utils/masks';
import {
  calcularResumoFechamentoCorretor,
  competenciaAtual,
  extrairCompetenciaContrato,
  formatarCompetenciaLabel,
  gerarIdFechamento,
  getNomesCorretoresContrato,
  SituacaoVisualComissao
} from '../utils/comissoes';
import { useToast } from './Toast';

interface FechamentoComissoesViewProps {
  contratos: ContratoLocacaoCompleto[];
  corretores: Corretor[];
  movimentos: ComissaoMovimento[];
  fechamentos: ComissaoFechamentoMensal[];
  dadosEmpresa: DadosImobiliaria;
  onUpdateContrato: (contratoAtualizado: ContratoLocacaoCompleto) => void;
  onSaveMovimento: (movimento: ComissaoMovimento) => void;
  onDeleteMovimento: (id: string) => void;
  onSaveFechamento: (fechamento: ComissaoFechamentoMensal) => void;
}

const formatBRL = (valor: number) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function deslocarCompetencia(competencia: string, deltaMeses: number): string {
  const m = competencia.match(/^(\d{4})-(\d{2})$/);
  if (!m) return competenciaAtual();
  const data = new Date(Number(m[1]), Number(m[2]) - 1 + deltaMeses, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}

function obterCorretorPrincipalNomes(corretores: Corretor[], contratos: ContratoLocacaoCompleto[]): string[] {
  const setNomes = new Map<string, string>();

  // Prioriza Nino e Cristina sempre visíveis para o Manoel
  const buscarNomePorTrecho = (trecho: string, fallback: string) => {
    const achado = corretores.find((c) => c.nome.toLowerCase().includes(trecho));
    return achado ? achado.nome : fallback;
  };
  const nomeNino = buscarNomePorTrecho('nino', 'Nino');
  const nomeCris = buscarNomePorTrecho('cristina', 'Cristina');
  setNomes.set(nomeNino.toLowerCase(), nomeNino);
  setNomes.set(nomeCris.toLowerCase(), nomeCris);

  for (const c of corretores) {
    if (isMembroElegivelContrato(c)) {
      const k = c.nome.trim().toLowerCase();
      if (!setNomes.has(k)) setNomes.set(k, c.nome);
    }
  }

  for (const ctr of contratos) {
    for (const nome of getNomesCorretoresContrato(ctr)) {
      const k = nome.trim().toLowerCase();
      if (k && !setNomes.has(k)) setNomes.set(k, nome);
    }
  }

  return Array.from(setNomes.values());
}

const BADGE_CLASSES_SITUACAO: Record<
  SituacaoVisualComissao,
  { badge: string; row: string; label: string }
> = {
  paga: {
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
    row: 'border-l-4 border-l-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/10',
    label: 'Comissão paga'
  },
  pendente_abertura: {
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    row: 'border-l-4 border-l-amber-500 bg-amber-50/40 dark:bg-amber-950/10',
    label: 'Em abertura (a pagar)'
  },
  a_pagar_fechado: {
    badge:
      'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800',
    row: 'border-l-4 border-l-red-600 bg-red-50/40 dark:bg-red-950/10',
    label: 'Contrato fechado (a pagar)'
  }
};

export const FechamentoComissoesView: React.FC<FechamentoComissoesViewProps> = ({
  contratos,
  corretores,
  movimentos,
  fechamentos,
  dadosEmpresa,
  onUpdateContrato,
  onSaveMovimento,
  onDeleteMovimento,
  onSaveFechamento
}) => {
  const { showToast } = useToast();

  // Competência padrão: mês dos contratos mais recentes ou mês atual
  const [competencia, setCompetencia] = useState<string>(() => {
    if (contratos.length > 0) {
      const comps = contratos.map(extrairCompetenciaContrato).sort().reverse();
      return comps[0] || competenciaAtual();
    }
    return competenciaAtual();
  });

  const listaCorretores = useMemo(
    () => obterCorretorPrincipalNomes(corretores, contratos),
    [corretores, contratos]
  );

  const nomeNino = useMemo(
    () => listaCorretores.find((n) => n.toLowerCase().includes('nino')) || 'Nino',
    [listaCorretores]
  );
  const nomeCris = useMemo(
    () => listaCorretores.find((n) => n.toLowerCase().includes('cristina')) || 'Cristina',
    [listaCorretores]
  );

  // 'todos' mostra consolidado + Nino/Cris e demais; ou um corretor específico
  const [corretorFiltro, setCorretorFiltro] = useState<string>('todos');
  const [incluirEmAbertura, setIncluirEmAbertura] = useState<boolean>(true);
  const [subAba, setSubAba] = useState<'fechamento' | 'relatorios'>('fechamento');

  // Formulário de lançamento de crédito / débito
  const [mostrarFormMov, setMostrarFormMov] = useState(false);
  const [movIdEdicao, setMovIdEdicao] = useState<string | null>(null);
  const [movCorretor, setMovCorretor] = useState<string>(nomeNino);
  const [movTipo, setMovTipo] = useState<TipoMovimentoComissao>('credito');
  const [movDescricao, setMovDescricao] = useState('');
  const [movValor, setMovValor] = useState('');
  const [movData, setMovData] = useState(() => new Date().toLocaleDateString('pt-BR'));
  const [movContratoNumero, setMovContratoNumero] = useState('');
  const [movStatus, setMovStatus] = useState<StatusMovimentoComissao>('pendente');
  const [movObs, setMovObs] = useState('');
  const [obsFechamento, setObsFechamento] = useState('');

  const corretoresAlvo = useMemo(
    () => (corretorFiltro === 'todos' ? listaCorretores : [corretorFiltro]),
    [corretorFiltro, listaCorretores]
  );

  const resumosPorCorretor = useMemo(() => {
    return corretoresAlvo.map((nome) =>
      calcularResumoFechamentoCorretor({
        corretorNome: nome,
        competencia,
        contratos,
        movimentos,
        corretoresLista: corretores,
        incluirEmAbertura
      })
    );
  }, [corretoresAlvo, competencia, contratos, movimentos, corretores, incluirEmAbertura]);

  const resumoNino = useMemo(
    () =>
      calcularResumoFechamentoCorretor({
        corretorNome: nomeNino,
        competencia,
        contratos,
        movimentos,
        corretoresLista: corretores,
        incluirEmAbertura
      }),
    [nomeNino, competencia, contratos, movimentos, corretores, incluirEmAbertura]
  );

  const resumoCris = useMemo(
    () =>
      calcularResumoFechamentoCorretor({
        corretorNome: nomeCris,
        competencia,
        contratos,
        movimentos,
        corretoresLista: corretores,
        incluirEmAbertura
      }),
    [nomeCris, competencia, contratos, movimentos, corretores, incluirEmAbertura]
  );

  // Consolidado do filtro atual
  const consolidado = useMemo(() => {
    const itensContratos = resumosPorCorretor.flatMap((r) => r.itensContratos);
    const movs = resumosPorCorretor.flatMap((r) => r.movimentos);
    const arred = (n: number) => Number(n.toFixed(2));

    const totalContratosGerado = arred(
      resumosPorCorretor.reduce((acc, r) => acc + r.totalContratosGerado, 0)
    );
    const totalContratosPago = arred(
      resumosPorCorretor.reduce((acc, r) => acc + r.totalContratosPago, 0)
    );
    const totalContratosAPagar = arred(
      resumosPorCorretor.reduce((acc, r) => acc + r.totalContratosAPagar, 0)
    );
    const totalCreditos = arred(
      resumosPorCorretor.reduce((acc, r) => acc + r.totalCreditos, 0)
    );
    const totalDebitos = arred(
      resumosPorCorretor.reduce((acc, r) => acc + r.totalDebitos, 0)
    );
    const saldoLiquido = arred(totalContratosGerado + totalCreditos - totalDebitos);
    const saldoRestanteAPagar = arred(totalContratosAPagar + totalCreditos - totalDebitos);

    return {
      itensContratos,
      movimentos: movs,
      totalContratosGerado,
      totalContratosPago,
      totalContratosAPagar,
      totalCreditos,
      totalDebitos,
      saldoLiquido,
      saldoRestanteAPagar
    };
  }, [resumosPorCorretor]);

  // Evolução dos últimos 6 meses (incluindo o mês selecionado como âncora)
  const serieUltimos6Meses = useMemo(() => {
    const meses: string[] = [];
    for (let i = 5; i >= 0; i--) {
      meses.push(deslocarCompetencia(competencia, -i));
    }
    return meses.map((comp) => {
      const nino = calcularResumoFechamentoCorretor({
        corretorNome: nomeNino,
        competencia: comp,
        contratos,
        movimentos,
        corretoresLista: corretores,
        incluirEmAbertura
      });
      const cris = calcularResumoFechamentoCorretor({
        corretorNome: nomeCris,
        competencia: comp,
        contratos,
        movimentos,
        corretoresLista: corretores,
        incluirEmAbertura
      });
      const outros = listaCorretores
        .filter((n) => n !== nomeNino && n !== nomeCris)
        .map((n) =>
          calcularResumoFechamentoCorretor({
            corretorNome: n,
            competencia: comp,
            contratos,
            movimentos,
            corretoresLista: corretores,
            incluirEmAbertura
          })
        );

      const totalLiquidoOutros = outros.reduce((a, r) => a + r.saldoLiquido, 0);
      const totalGeral = Number((nino.saldoLiquido + cris.saldoLiquido + totalLiquidoOutros).toFixed(2));

      return {
        competencia: comp,
        labelCurto: `${comp.slice(5)}/${comp.slice(2, 4)}`,
        ninoLiquido: nino.saldoLiquido,
        crisLiquido: cris.saldoLiquido,
        totalGeral
      };
    });
  }, [competencia, nomeNino, nomeCris, listaCorretores, contratos, movimentos, corretores, incluirEmAbertura]);

  const maxGrafico6Meses = useMemo(
    () => Math.max(100, ...serieUltimos6Meses.map((s) => Math.max(0, s.totalGeral))),
    [serieUltimos6Meses]
  );

  // Registro de fechamento salvo para a competência + corretor selecionado
  const alvoRegistroFechamento = corretorFiltro === 'todos' ? 'Consolidado' : corretorFiltro;
  const fechamentoAtual = useMemo(
    () =>
      fechamentos.find(
        (f) =>
          f.competencia === competencia &&
          f.corretorNome.trim().toLowerCase() === alvoRegistroFechamento.trim().toLowerCase()
      ) || null,
    [fechamentos, competencia, alvoRegistroFechamento]
  );

  // Histórico mensal completo para a aba de Relatórios
  const competenciasDisponiveis = useMemo(() => {
    const set = new Set<string>([competencia]);
    for (const c of contratos) set.add(extrairCompetenciaContrato(c));
    for (const m of movimentos) set.add(m.competencia);
    for (const f of fechamentos) set.add(f.competencia);
    return Array.from(set).sort().reverse();
  }, [competencia, contratos, movimentos, fechamentos]);

  const abrirNovoMovimento = (tipoPadrao: TipoMovimentoComissao) => {
    setMovIdEdicao(null);
    setMovCorretor(corretorFiltro === 'todos' ? nomeNino : corretorFiltro);
    setMovTipo(tipoPadrao);
    setMovDescricao('');
    setMovValor('');
    setMovData(new Date().toLocaleDateString('pt-BR'));
    setMovContratoNumero('');
    setMovStatus('pendente');
    setMovObs('');
    setMostrarFormMov(true);
  };

  const abrirEdicaoMovimento = (mov: ComissaoMovimento) => {
    setMovIdEdicao(mov.id);
    setMovCorretor(mov.corretorNome);
    setMovTipo(mov.tipo);
    setMovDescricao(mov.descricao);
    setMovValor(String(mov.valor));
    setMovData(mov.dataLancamento || '');
    setMovContratoNumero(mov.contratoNumero || '');
    setMovStatus(mov.status);
    setMovObs(mov.observacao || '');
    setMostrarFormMov(true);
  };

  const handleSalvarMovimento = (e: React.FormEvent) => {
    e.preventDefault();
    const valorNum = Number(movValor.replace(',', '.'));
    if (!movDescricao.trim() || isNaN(valorNum) || valorNum <= 0) {
      showToast('Informe descrição e um valor maior que zero.', 'error');
      return;
    }

    const movimento: ComissaoMovimento = {
      id: movIdEdicao || `mov_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      competencia,
      corretorNome: movCorretor,
      tipo: movTipo,
      descricao: movDescricao.trim(),
      valor: Number(valorNum.toFixed(2)),
      dataLancamento: movData.trim() || new Date().toLocaleDateString('pt-BR'),
      contratoNumero: movContratoNumero.trim() || undefined,
      status: movStatus,
      observacao: movObs.trim() || undefined
    };

    onSaveMovimento(movimento);
    setMostrarFormMov(false);
    showToast(
      `${movTipo === 'credito' ? 'Crédito' : 'Débito'} salvo para ${movCorretor} (${formatarCompetenciaLabel(competencia)}).`,
      'success'
    );
  };

  const handleToggleComissaoContrato = (contrato: ContratoLocacaoCompleto, corretorNome: string) => {
    const atual = Boolean(contrato.comissoesPagas?.[corretorNome]);
    const atualizado: ContratoLocacaoCompleto = {
      ...contrato,
      comissoesPagas: {
        ...(contrato.comissoesPagas || {}),
        [corretorNome]: !atual
      }
    };
    onUpdateContrato(atualizado);
    showToast(
      `Comissão de ${corretorNome} (Contrato Nº ${contrato.numeroOrdem}) marcada como ${!atual ? 'Paga' : 'A pagar'}.`,
      !atual ? 'success' : 'info'
    );
  };

  const handleAlternarStatusFechamento = (novoStatus: 'fechado' | 'aberto') => {
    const fechamento: ComissaoFechamentoMensal = {
      id: fechamentoAtual?.id || gerarIdFechamento(competencia, alvoRegistroFechamento),
      competencia,
      corretorNome: alvoRegistroFechamento,
      status: novoStatus,
      incluiuEmAbertura: incluirEmAbertura,
      totalContratos: consolidado.totalContratosGerado,
      totalCreditos: consolidado.totalCreditos,
      totalDebitos: consolidado.totalDebitos,
      valorLiquido: consolidado.saldoLiquido,
      totalContratosQtd: consolidado.itensContratos.length,
      observacao: obsFechamento.trim() || fechamentoAtual?.observacao,
      fechadoEm: novoStatus === 'fechado' ? new Date().toISOString() : undefined
    };

    onSaveFechamento(fechamento);
    showToast(
      novoStatus === 'fechado'
        ? `Fechamento de ${alvoRegistroFechamento} (${formatarCompetenciaLabel(competencia)}) registrado!`
        : `Fechamento de ${alvoRegistroFechamento} (${formatarCompetenciaLabel(competencia)}) reaberto para ajustes.`,
      novoStatus === 'fechado' ? 'success' : 'info'
    );
  };

  const handleExportarCsv = () => {
    const linhas: string[] = [
      'Tipo;Competencia;Corretor;Contrato;Imovel/Descricao;Base;Regra;Valor;Situacao'
    ];

    for (const item of consolidado.itensContratos) {
      linhas.push(
        [
          'Contrato',
          competencia,
          item.corretorNome,
          `Nº ${item.contrato.numeroOrdem}`,
          `${item.contrato.imovelEndereco} (${item.contrato.locatario.nome})`.replace(/;/g, ','),
          item.baseComissao.toFixed(2).replace('.', ','),
          item.regraLabel,
          item.valorComissao.toFixed(2).replace('.', ','),
          BADGE_CLASSES_SITUACAO[item.situacaoVisual].label
        ].join(';')
      );
    }

    for (const mov of consolidado.movimentos) {
      linhas.push(
        [
          mov.tipo === 'credito' ? 'Crédito (+)' : 'Débito (-)',
          competencia,
          mov.corretorNome,
          mov.contratoNumero ? `Nº ${mov.contratoNumero}` : '-',
          mov.descricao.replace(/;/g, ','),
          '-',
          mov.dataLancamento,
          `${mov.tipo === 'debito' ? '-' : ''}${mov.valor.toFixed(2).replace('.', ',')}`,
          mov.status === 'compensado' ? 'Compensado' : 'Pendente'
        ].join(';')
      );
    }

    linhas.push(
      `RESUMO;${competencia};${alvoRegistroFechamento};-;Contratos + Créditos - Débitos;-;-;${consolidado.saldoLiquido.toFixed(2).replace('.', ',')};-`
    );

    const blob = new Blob(['\uFEFF' + linhas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fechamento-comissao-${competencia}-${alvoRegistroFechamento.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Relatório CSV exportado!', 'success');
  };

  const handleImprimirRecibo = () => {
    const win = window.open('', '_blank', 'width=920,height=720');
    if (!win) {
      showToast('Permita pop-ups para visualizar a impressão do recibo.', 'info');
      return;
    }

    const linhasContratosHtml = consolidado.itensContratos
      .map(
        (item) => `
        <tr>
          <td>Nº ${item.contrato.numeroOrdem}</td>
          <td>${item.corretorNome}</td>
          <td>${item.contrato.imovelEndereco} — ${item.contrato.locatario.nome}</td>
          <td style="text-align:right">${formatBRL(item.baseComissao)}</td>
          <td>${item.regraLabel}</td>
          <td style="text-align:right;font-weight:700">${formatBRL(item.valorComissao)}</td>
          <td>${BADGE_CLASSES_SITUACAO[item.situacaoVisual].label}</td>
        </tr>`
      )
      .join('');

    const linhasMovHtml = consolidado.movimentos
      .map(
        (mov) => `
        <tr>
          <td>${mov.dataLancamento || '-'}</td>
          <td>${mov.corretorNome}</td>
          <td>${mov.tipo === 'credito' ? 'Crédito' : 'Débito'}</td>
          <td>${mov.descricao}${mov.contratoNumero ? ` · Contrato nº ${mov.contratoNumero}` : ''}</td>
          <td style="text-align:right;font-weight:700;color:${mov.tipo === 'credito' ? '#047857' : '#B91C1C'}">
            ${mov.tipo === 'credito' ? '+' : '-'} ${formatBRL(mov.valor)}
          </td>
        </tr>`
      )
      .join('');

    win.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Fechamento de comissão — ${alvoRegistroFechamento} — ${formatarCompetenciaLabel(competencia)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; padding: 28px; font-size: 12px; }
    h1 { margin: 0; font-size: 18px; color: #991B1B; }
    .sub { color: #4B5563; margin-top: 4px; font-size: 12px; }
    .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0; }
    .card { border: 1px solid #D1D5DB; border-radius: 8px; padding: 10px; background: #F9FAFB; }
    .card small { display: block; color: #6B7280; font-size: 11px; font-weight: 600; }
    .card strong { font-size: 15px; display: block; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 20px; }
    th, td { border: 1px solid #E5E7EB; padding: 7px 8px; text-align: left; }
    th { background: #F3F4F6; font-size: 11px; }
    .assinatura { margin-top: 38px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; text-align: center; }
    .linha { border-top: 1px solid #374151; padding-top: 6px; font-size: 11px; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <h1>${dadosEmpresa.nomeFantasia} — Fechamento mensal de comissões</h1>
      <div class="sub">CRECI ${dadosEmpresa.creci} · Competência: <strong>${formatarCompetenciaLabel(competencia)}</strong> · Escopo: <strong>${alvoRegistroFechamento}</strong></div>
    </div>
    <button onclick="window.print()" style="padding:8px 14px;background:#B91C1C;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold;">Imprimir</button>
  </div>

  <div class="cards">
    <div class="card"><small>Comissões de contratos</small><strong>${formatBRL(consolidado.totalContratosGerado)}</strong></div>
    <div class="card"><small>Créditos</small><strong style="color:#047857">+${formatBRL(consolidado.totalCreditos)}</strong></div>
    <div class="card"><small>Débitos</small><strong style="color:#B91C1C">-${formatBRL(consolidado.totalDebitos)}</strong></div>
    <div class="card"><small>Líquido do fechamento</small><strong>${formatBRL(consolidado.saldoLiquido)}</strong></div>
  </div>

  <h3>Comissões geradas por contratos</h3>
  <table>
    <thead>
      <tr><th>Contrato</th><th>Corretor</th><th>Imóvel e locatário</th><th style="text-align:right">Base</th><th>Regra</th><th style="text-align:right">Comissão</th><th>Situação</th></tr>
    </thead>
    <tbody>${linhasContratosHtml || '<tr><td colspan="7" style="text-align:center;color:#6B7280">Nenhum contrato nesta competência</td></tr>'}</tbody>
  </table>

  <h3>Créditos e débitos lançados</h3>
  <table>
    <thead>
      <tr><th>Data</th><th>Corretor</th><th>Tipo</th><th>Descrição</th><th style="text-align:right">Valor</th></tr>
    </thead>
    <tbody>${linhasMovHtml || '<tr><td colspan="5" style="text-align:center;color:#6B7280">Nenhum ajuste avulso lançado neste mês</td></tr>'}</tbody>
  </table>

  <div style="padding:12px;border:1px solid #D1D5DB;border-radius:8px;background:#FEF2F2;">
    <strong>Total líquido a repassar: ${formatBRL(consolidado.saldoLiquido)}</strong>
    &nbsp;|&nbsp; Já pago em contratos: ${formatBRL(consolidado.totalContratosPago)}
    &nbsp;|&nbsp; Saldo restante a pagar: <strong>${formatBRL(consolidado.saldoRestanteAPagar)}</strong>
  </div>

  <div class="assinatura">
    <div class="linha">${dadosEmpresa.nomeFantasia} · Responsável</div>
    <div class="linha">${alvoRegistroFechamento} · Recebedor</div>
  </div>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho e Filtros */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-3 border-b border-[#E2DFD7] dark:border-[#252B37]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619] dark:text-white tracking-tight">
            Fechamento de Comissões
          </h1>
          <p className="text-sm text-[#525866] dark:text-slate-400 mt-1">
            Apuração mensal de <strong>{nomeNino}</strong>, <strong>{nomeCris}</strong> e equipe, com lançamento de créditos, débitos e relatórios.
          </p>
        </div>

        {/* Navegador de Competência */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-lg p-1 gap-1">
            <button
              type="button"
              aria-label="Mês anterior"
              onClick={() => setCompetencia((c) => deslocarCompetencia(c, -1))}
              className="p-1.5 rounded hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] text-[#525866] dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              aria-label="Competência mensal"
              value={competencia}
              onChange={(e) => e.target.value && setCompetencia(e.target.value)}
              className="text-xs sm:text-sm font-bold px-2 py-1 bg-transparent text-[#141619] dark:text-white outline-none tabular-nums"
            />
            <button
              type="button"
              aria-label="Próximo mês"
              onClick={() => setCompetencia((c) => deslocarCompetencia(c, 1))}
              className="p-1.5 rounded hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] text-[#525866] dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => abrirNovoMovimento('credito')}
            className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Crédito</span>
          </button>

          <button
            type="button"
            onClick={() => abrirNovoMovimento('debito')}
            className="px-3 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
            <span>Débito</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtro de Corretores + Checkbox Contratos em Abertura + Legenda */}
      <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCorretorFiltro('todos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              corretorFiltro === 'todos'
                ? 'bg-[#B91C1C] text-white'
                : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-300 hover:text-[#141619] dark:hover:text-white border border-[#E2DFD7] dark:border-[#252B37]'
            }`}
          >
            Todos
          </button>

          <button
            type="button"
            onClick={() => setCorretorFiltro(nomeNino)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              corretorFiltro === nomeNino
                ? 'bg-[#B91C1C] text-white'
                : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-300 hover:text-[#141619] dark:hover:text-white border border-[#E2DFD7] dark:border-[#252B37]'
            }`}
          >
            {nomeNino}
          </button>

          <button
            type="button"
            onClick={() => setCorretorFiltro(nomeCris)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              corretorFiltro === nomeCris
                ? 'bg-[#B91C1C] text-white'
                : 'bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-300 hover:text-[#141619] dark:hover:text-white border border-[#E2DFD7] dark:border-[#252B37]'
            }`}
          >
            {nomeCris}
          </button>

          {listaCorretores.filter((n) => n !== nomeNino && n !== nomeCris).length > 0 && (
            <select
              aria-label="Filtrar outro corretor"
              value={
                corretorFiltro !== 'todos' && corretorFiltro !== nomeNino && corretorFiltro !== nomeCris
                  ? corretorFiltro
                  : ''
              }
              onChange={(e) => setCorretorFiltro(e.target.value || 'todos')}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[#141619] dark:text-slate-200 font-semibold cursor-pointer"
            >
              <option value="">Outros corretores...</option>
              {listaCorretores
                .filter((n) => n !== nomeNino && n !== nomeCris)
                .map((nome) => (
                  <option key={nome} value={nome}>
                    {nome}
                  </option>
                ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#141619] dark:text-slate-200">
            <input
              type="checkbox"
              checked={incluirEmAbertura}
              onChange={(e) => setIncluirEmAbertura(e.target.checked)}
              className="rounded text-amber-500 w-4 h-4"
            />
            <span>Incluir contratos em abertura</span>
          </label>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Pago
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Em abertura
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              Fechado a pagar
            </span>
          </div>
        </div>
      </div>

      {/* PEQUENO DASHBOARD: 4 KPIs + MINI COMPARATIVO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-1">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400">
            Comissões geradas
          </span>
          <p className="font-display text-2xl font-bold text-[#141619] dark:text-white tabular-nums">
            {formatBRL(consolidado.totalContratosGerado)}
          </p>
          <span className="text-xs text-[#525866] dark:text-slate-400 block tabular-nums">
            {consolidado.itensContratos.length}{' '}
            {consolidado.itensContratos.length === 1 ? 'vínculo' : 'vínculos'} · Pago:{' '}
            {formatBRL(consolidado.totalContratosPago)}
          </span>
        </div>

        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-1">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400">
            Créditos e débitos avulsos
          </span>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              +{formatBRL(consolidado.totalCreditos)}
            </span>
            <span className="font-display text-lg font-bold text-[#B91C1C] dark:text-red-400 tabular-nums">
              -{formatBRL(consolidado.totalDebitos)}
            </span>
          </div>
          <span className="text-xs text-[#525866] dark:text-slate-400 block">
            {consolidado.movimentos.length}{' '}
            {consolidado.movimentos.length === 1 ? 'lançamento no mês' : 'lançamentos no mês'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-1">
          <span className="text-xs font-semibold text-[#525866] dark:text-slate-400">
            Líquido do fechamento
          </span>
          <p className="font-display text-2xl font-bold text-[#141619] dark:text-white tabular-nums">
            {formatBRL(consolidado.saldoLiquido)}
          </p>
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 block tabular-nums">
            Restante a repassar: {formatBRL(consolidado.saldoRestanteAPagar)}
          </span>
        </div>

        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#525866] dark:text-slate-400">
              Situação do mês
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                fechamentoAtual?.status === 'fechado'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {fechamentoAtual?.status === 'fechado' ? 'Mês fechado' : 'Em aberto'}
            </span>
          </div>

          {fechamentoAtual?.status === 'fechado' ? (
            <button
              type="button"
              onClick={() => handleAlternarStatusFechamento('aberto')}
              className="w-full py-2 px-3 rounded-lg bg-[#EFECE6] hover:bg-[#E2DFD7] dark:bg-[#1C212B] dark:hover:bg-[#252B37] text-[#141619] dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Reabrir mês</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleAlternarStatusFechamento('fechado')}
              className="w-full py-2 px-3 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Fechar mês</span>
            </button>
          )}
        </div>
      </div>

      {/* Resumo Comparativo Nino x Cris + Mini Evolução 6 meses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#141619] dark:text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#B91C1C]" />
              Comparativo Nino e Cristina
            </h2>
            <span className="text-[11px] text-[#525866] dark:text-slate-400">
              Clique para filtrar
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { nome: nomeNino, resumo: resumoNino, corBarra: 'bg-[#B91C1C]' },
              { nome: nomeCris, resumo: resumoCris, corBarra: 'bg-sky-600' }
            ].map(({ nome, resumo, corBarra }) => {
              const somaBase = Math.max(1, resumoNino.saldoLiquido + resumoCris.saldoLiquido);
              const pctBarra = Math.max(0, Math.min(100, Math.round((resumo.saldoLiquido / somaBase) * 100)));
              return (
                <button
                  key={nome}
                  type="button"
                  onClick={() => setCorretorFiltro(nome)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    corretorFiltro === nome
                      ? 'border-[#B91C1C] bg-red-50/40 dark:bg-red-950/20'
                      : 'border-[#E2DFD7] dark:border-[#252B37] bg-[#F7F6F2] dark:bg-[#0D1014] hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-[#141619] dark:text-white">
                    <span>{nome}</span>
                    <span className="tabular-nums">{formatBRL(resumo.saldoLiquido)}</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2DFD7] dark:bg-[#252B37] rounded-full overflow-hidden my-2">
                    <div className={`h-full ${corBarra} rounded-full`} style={{ width: `${pctBarra}%` }} />
                  </div>
                  <div className="flex flex-wrap justify-between gap-1 text-[11px] text-[#525866] dark:text-slate-400 tabular-nums">
                    <span>Contratos: {formatBRL(resumo.totalContratosGerado)}</span>
                    <span>
                      Ajustes: {formatBRL(resumo.totalCreditos - resumo.totalDebitos)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mini gráfico últimos 6 meses */}
        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#141619] dark:text-white flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#B91C1C]" />
              Evolução nos últimos 6 meses
            </h2>
            <span className="text-[11px] text-[#525866] dark:text-slate-400">
              Líquido total
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2">
            {serieUltimos6Meses.map((ponto) => {
              const alturaPct = Math.max(6, Math.round((Math.max(0, ponto.totalGeral) / maxGrafico6Meses) * 100));
              const ativo = ponto.competencia === competencia;
              return (
                <button
                  key={ponto.competencia}
                  type="button"
                  onClick={() => setCompetencia(ponto.competencia)}
                  title={`${formatarCompetenciaLabel(ponto.competencia)}: ${formatBRL(ponto.totalGeral)}`}
                  className="flex flex-col items-center justify-end h-full gap-1 group cursor-pointer"
                >
                  <span className="text-[10px] font-bold text-[#525866] dark:text-slate-400 tabular-nums truncate max-w-full">
                    {ponto.totalGeral > 0 ? `R$ ${Math.round(ponto.totalGeral)}` : '-'}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[34px] rounded-t-md transition-all ${
                        ativo
                          ? 'bg-[#B91C1C]'
                          : 'bg-[#E2DFD7] dark:bg-[#252B37] group-hover:bg-[#B91C1C]/70'
                      }`}
                      style={{ height: `${ponto.totalGeral > 0 ? alturaPct : 6}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-bold tabular-nums ${
                      ativo ? 'text-[#B91C1C] dark:text-red-400' : 'text-[#525866] dark:text-slate-400'
                    }`}
                  >
                    {ponto.labelCurto}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sub-abas: Extrato & Fechamento vs Relatórios Históricos */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#EFECE6] dark:bg-[#0D1014] p-1 rounded-lg border border-[#E2DFD7] dark:border-[#252B37]">
          <button
            type="button"
            onClick={() => setSubAba('fechamento')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subAba === 'fechamento'
                ? 'bg-white dark:bg-[#1C212B] text-[#141619] dark:text-white shadow-xs'
                : 'text-[#525866] dark:text-slate-400'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>Extrato e lançamentos</span>
          </button>
          <button
            type="button"
            onClick={() => setSubAba('relatorios')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subAba === 'relatorios'
                ? 'bg-white dark:bg-[#1C212B] text-[#141619] dark:text-white shadow-xs'
                : 'text-[#525866] dark:text-slate-400'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Relatório histórico mensal</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleImprimirRecibo}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-xs font-bold text-[#141619] dark:text-slate-200 hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>Imprimir recibo</span>
          </button>
          <button
            type="button"
            onClick={handleExportarCsv}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] text-xs font-bold text-[#141619] dark:text-slate-200 hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Formulário de Crédito / Débito */}
      {mostrarFormMov && (
        <form
          onSubmit={handleSalvarMovimento}
          className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 space-y-3 animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141619] dark:text-white">
              {movIdEdicao ? 'Editar lançamento' : `Novo lançamento em ${formatarCompetenciaLabel(competencia)}`}
            </h3>
            <button
              type="button"
              onClick={() => setMostrarFormMov(false)}
              className="text-xs font-semibold text-[#525866] hover:text-[#141619] dark:hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Corretor
              </label>
              <select
                value={movCorretor}
                onChange={(e) => setMovCorretor(e.target.value)}
                className="w-full p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] font-semibold"
              >
                {listaCorretores.map((nome) => (
                  <option key={nome} value={nome}>
                    {nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Tipo
              </label>
              <div className="grid grid-cols-2 gap-1 bg-[#F7F6F2] dark:bg-[#0D1014] p-0.5 rounded-lg border border-[#E2DFD7] dark:border-[#252B37]">
                <button
                  type="button"
                  onClick={() => setMovTipo('credito')}
                  className={`py-1.5 rounded text-xs font-bold cursor-pointer ${
                    movTipo === 'credito'
                      ? 'bg-emerald-700 text-white'
                      : 'text-[#525866] dark:text-slate-400'
                  }`}
                >
                  + Crédito
                </button>
                <button
                  type="button"
                  onClick={() => setMovTipo('debito')}
                  className={`py-1.5 rounded text-xs font-bold cursor-pointer ${
                    movTipo === 'debito'
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-[#525866] dark:text-slate-400'
                  }`}
                >
                  - Débito
                </button>
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Descrição *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Vale adiantamento, bônus captação, estorno..."
                value={movDescricao}
                onChange={(e) => setMovDescricao(e.target.value)}
                className="w-full p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Valor em reais *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="0,00"
                value={movValor}
                onChange={(e) => setMovValor(e.target.value)}
                className="w-full p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Data
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="DD/MM/AAAA"
                  value={movData}
                  onChange={(e) => setMovData(maskData(e.target.value))}
                  className="w-full pl-2.5 pr-8 p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] tabular-nums"
                />
                <div className="absolute right-1.5 w-6 h-6 flex items-center justify-center text-slate-500">
                  <Calendar className="w-3.5 h-3.5 pointer-events-none" />
                  <input
                    type="date"
                    aria-label="Calendário data lançamento"
                    value={brToIsoDate(movData)}
                    onChange={(e) => {
                      const br = isoToBrDate(e.target.value);
                      if (br) setMovData(br);
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Contrato vinculado
              </label>
              <input
                type="text"
                placeholder="Ex: 93"
                value={movContratoNumero}
                onChange={(e) => setMovContratoNumero(e.target.value)}
                className="w-full p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37]"
              />
            </div>
            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Status
              </label>
              <select
                value={movStatus}
                onChange={(e) => setMovStatus(e.target.value as StatusMovimentoComissao)}
                className="w-full p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] font-semibold"
              >
                <option value="pendente">Pendente</option>
                <option value="compensado">Compensado</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#525866] dark:text-slate-400 block mb-1">
                Observação
              </label>
              <input
                type="text"
                placeholder="Detalhes extras..."
                value={movObs}
                onChange={(e) => setMovObs(e.target.value)}
                className="w-full p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37]"
              />
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white font-bold cursor-pointer"
            >
              Salvar lançamento
            </button>
          </div>
        </form>
      )}

      {subAba === 'fechamento' ? (
        <div className="space-y-5">
          {/* Bloco 1: Comissões geradas pelos contratos */}
          <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2DFD7] dark:border-[#252B37] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#141619] dark:text-white">
                Comissões dos contratos · {consolidado.itensContratos.length}
              </h3>
              <span className="text-xs font-bold tabular-nums text-[#141619] dark:text-slate-200">
                Subtotal: {formatBRL(consolidado.totalContratosGerado)}
              </span>
            </div>

            {consolidado.itensContratos.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#525866] dark:text-slate-400">
                Nenhuma comissão de contrato encontrada para <strong>{formatarCompetenciaLabel(competencia)}</strong> com os filtros atuais.
              </div>
            ) : (
              <div className="divide-y divide-[#E2DFD7] dark:divide-[#252B37]">
                {consolidado.itensContratos.map((item) => {
                  const visual = BADGE_CLASSES_SITUACAO[item.situacaoVisual];
                  return (
                    <div
                      key={`${item.contrato.id}_${item.corretorNome}`}
                      className={`p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${visual.row}`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-sm text-[#141619] dark:text-white">
                            Contrato Nº {item.contrato.numeroOrdem}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900 border border-[#E2DFD7] dark:border-[#252B37] text-[11px] font-bold text-[#141619] dark:text-slate-200">
                            {item.corretorNome}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${visual.badge}`}>
                            {visual.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#525866] dark:text-slate-300 truncate">
                          {item.contrato.imovelEndereco} • Inquilino: <strong>{item.contrato.locatario.nome}</strong>
                        </p>
                        <p className="text-[11px] text-[#525866] dark:text-slate-400 tabular-nums">
                          Aluguel base: {formatBRL(item.aluguelBase)} • 1ª locação: {item.pctPrimeiraLocacao || 100}% • Base comissão: {formatBRL(item.baseComissao)} ({item.regraLabel})
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right">
                          <span className="text-[10px] text-[#525866] dark:text-slate-400 block">
                            Comissão
                          </span>
                          <span className="font-display text-base font-bold text-[#141619] dark:text-white tabular-nums">
                            {formatBRL(item.valorComissao)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleComissaoContrato(item.contrato, item.corretorNome)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                            item.pago
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : item.emAbertura
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{item.pago ? 'Pago' : 'Marcar pago'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bloco 2: Créditos e Débitos avulsos */}
          <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2DFD7] dark:border-[#252B37] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#141619] dark:text-white">
                Créditos e débitos lançados · {consolidado.movimentos.length}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => abrirNovoMovimento('credito')}
                  className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  + Crédito
                </button>
                <button
                  type="button"
                  onClick={() => abrirNovoMovimento('debito')}
                  className="px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[#B91C1C] dark:text-red-300 text-xs font-bold cursor-pointer"
                >
                  - Débito
                </button>
              </div>
            </div>

            {consolidado.movimentos.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#525866] dark:text-slate-400">
                Nenhum crédito ou débito manual lançado para {formatarCompetenciaLabel(competencia)}.
              </div>
            ) : (
              <div className="divide-y divide-[#E2DFD7] dark:divide-[#252B37]">
                {consolidado.movimentos.map((mov) => (
                  <div
                    key={mov.id}
                    className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {mov.tipo === 'credito' ? (
                        <ArrowUpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <ArrowDownCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#141619] dark:text-white">
                            {mov.descricao}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37] text-[10px] font-bold">
                            {mov.corretorNome}
                          </span>
                          {mov.contratoNumero && (
                            <span className="text-[10px] font-semibold text-slate-500">
                              Contrato Nº {mov.contratoNumero}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#525866] dark:text-slate-400">
                          {mov.dataLancamento || '-'} {mov.observacao ? `• ${mov.observacao}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <span
                        className={`font-display text-sm font-bold tabular-nums ${
                          mov.tipo === 'credito'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#B91C1C] dark:text-red-400'
                        }`}
                      >
                        {mov.tipo === 'credito' ? '+' : '-'} {formatBRL(mov.valor)}
                      </span>

                      <button
                        type="button"
                        onClick={() => abrirEdicaoMovimento(mov)}
                        className="px-2 py-1 rounded border border-[#E2DFD7] dark:border-[#252B37] text-[11px] font-semibold hover:bg-[#EFECE6] dark:hover:bg-[#1C212B] cursor-pointer"
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        aria-label={`Excluir lançamento ${mov.descricao}`}
                        onClick={() => {
                          onDeleteMovimento(mov.id);
                          showToast('Lançamento excluído.', 'info');
                        }}
                        className="p-1.5 rounded border border-[#E2DFD7] dark:border-[#252B37] text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rodapé de conferência do fechamento */}
          <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <div className="text-xs text-[#525866] dark:text-slate-400">
                Conferência de {alvoRegistroFechamento} em {formatarCompetenciaLabel(competencia)}:
                {' '}Contratos <strong className="text-[#141619] dark:text-white">{formatBRL(consolidado.totalContratosGerado)}</strong>
                {' '}+ Créditos <strong className="text-emerald-700 dark:text-emerald-400">{formatBRL(consolidado.totalCreditos)}</strong>
                {' '}- Débitos <strong className="text-[#B91C1C] dark:text-red-400">{formatBRL(consolidado.totalDebitos)}</strong>
              </div>
              <input
                type="text"
                placeholder="Observação do fechamento mensal, ex: repasse via PIX"
                value={obsFechamento}
                onChange={(e) => setObsFechamento(e.target.value)}
                className="w-full text-xs p-2 rounded-lg bg-[#F7F6F2] dark:bg-[#0D1014] border border-[#E2DFD7] dark:border-[#252B37]"
              />
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <span className="text-xs font-semibold text-[#525866] dark:text-slate-400 block">
                  Líquido final
                </span>
                <span className="font-display text-2xl font-bold text-[#141619] dark:text-white tabular-nums">
                  {formatBRL(consolidado.saldoLiquido)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleAlternarStatusFechamento(fechamentoAtual?.status === 'fechado' ? 'aberto' : 'fechado')}
                className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  fechamentoAtual?.status === 'fechado'
                    ? 'bg-[#EFECE6] dark:bg-[#1C212B] text-[#141619] dark:text-white'
                    : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
                }`}
              >
                {fechamentoAtual?.status === 'fechado' ? (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>Reabrir mês</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Fechar mês</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ABA RELATÓRIOS HISTÓRICOS */
        <div className="bg-white dark:bg-[#151921] border border-[#E2DFD7] dark:border-[#252B37] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2DFD7] dark:border-[#252B37] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141619] dark:text-white">
              {corretorFiltro === 'todos'
                ? 'Relatório consolidado por competência'
                : `Relatório de ${corretorFiltro} por competência`}
            </h3>
            <span className="text-xs text-[#525866] dark:text-slate-400">
              Clique em um mês para detalhar
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F7F6F2] dark:bg-[#0D1014] text-[#525866] dark:text-slate-400 border-b border-[#E2DFD7] dark:border-[#252B37]">
                <tr>
                  <th className="py-2.5 px-4">Competência</th>
                  <th className="py-2.5 px-3 text-right">Contratos</th>
                  <th className="py-2.5 px-3 text-right">Comissões</th>
                  <th className="py-2.5 px-3 text-right">Créditos</th>
                  <th className="py-2.5 px-3 text-right">Débitos</th>
                  <th className="py-2.5 px-3 text-right">Líquido</th>
                  <th className="py-2.5 px-4 text-center">Fechamento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7] dark:divide-[#252B37]">
                {competenciasDisponiveis.map((comp) => {
                  const resumos = corretoresAlvo.map((nome) =>
                    calcularResumoFechamentoCorretor({
                      corretorNome: nome,
                      competencia: comp,
                      contratos,
                      movimentos,
                      corretoresLista: corretores,
                      incluirEmAbertura
                    })
                  );
                  const qtd = resumos.reduce((a, r) => a + r.itensContratos.length, 0);
                  const com = resumos.reduce((a, r) => a + r.totalContratosGerado, 0);
                  const cred = resumos.reduce((a, r) => a + r.totalCreditos, 0);
                  const deb = resumos.reduce((a, r) => a + r.totalDebitos, 0);
                  const liq = com + cred - deb;
                  const regFech = fechamentos.find(
                    (f) =>
                      f.competencia === comp &&
                      f.corretorNome.trim().toLowerCase() === alvoRegistroFechamento.trim().toLowerCase()
                  );

                  return (
                    <tr
                      key={comp}
                      onClick={() => {
                        setCompetencia(comp);
                        setSubAba('fechamento');
                      }}
                      className="hover:bg-[#F7F6F2] dark:hover:bg-[#0D1014] cursor-pointer"
                    >
                      <td className="py-2.5 px-4 font-bold text-[#141619] dark:text-white">
                        {formatarCompetenciaLabel(comp)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{qtd}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                        {formatBRL(com)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                        +{formatBRL(cred)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#B91C1C] dark:text-red-400">
                        -{formatBRL(deb)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#141619] dark:text-white">
                        {formatBRL(liq)}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            regFech?.status === 'fechado'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {regFech?.status === 'fechado' ? 'Fechado' : 'Em aberto'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
