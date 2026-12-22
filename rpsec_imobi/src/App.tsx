import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { DesktopView } from './components/DesktopView';
import { FechamentoComissoesView } from './components/FechamentoComissoesView';
import { ExploradorArquivosView, contratoPossuiPastaArquivo } from './components/ExploradorArquivosView';
import { AdminView } from './components/AdminView';
import { LoginView } from './components/LoginView';
import { INITIAL_CLIENTES, INITIAL_IMOVEIS, INITIAL_VISITAS } from './mockData';
import { INITIAL_CONTRATOS } from './mockContratos';
import { INITIAL_CORRETORES, carregarCargosDoStorage } from './mockCorretores';
import {
  CargoFuncao,
  Cliente,
  ComissaoFechamentoMensal,
  ComissaoMovimento,
  ContratoLocacaoCompleto,
  Corretor,
  DadosImobiliaria,
  DebitoCatalogoItem,
  Imovel,
  PastaArquivoContrato,
  PerfilCargo,
  VisitaLead
} from './types';
import { ToastProvider, useToast } from './components/Toast';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { contratoTemComissaoPendente } from './utils/comissoes';
import {
  adicionarCargoSupabase,
  atualizarCargoPerfilSupabase,
  carregarDadosHomologacao,
  carregarDebitosCatalogoSupabase,
  excluirComissaoMovimentoSupabase,
  excluirContratoSupabase,
  excluirCorretorSupabase,
  excluirDebitoCatalogoSupabase,
  excluirPastaArquivoSupabase,
  obterVinculoUsuarioEmpresa,
  removerCargoSupabase,
  salvarComissaoFechamentoSupabase,
  salvarComissaoMovimentoSupabase,
  salvarContratoSupabase,
  salvarCorretorSupabase,
  salvarDebitoCatalogoSupabase,
  salvarEmpresaSupabase,
  salvarPastaArquivoSupabase
} from './services/imobiRepository';

const DEFAULT_DADOS_EMPRESA: DadosImobiliaria = {
  nomeFantasia: 'Manoel Jerônimo Imóveis',
  creci: '278536-J',
  regiaoCreci: '2ª Região / SP',
  email: 'manoel.jeronimo@imobiliariajeronimo.com.br',
  telefone: '(19) 99303-0194',
  site: 'https://imobiliariajeronimo.com.br',
  endereco: 'Centro, Mococa / SP',
  cidade: 'Mococa / SP',
  observacaoSede: 'Atendimento regional'
};

interface UsuarioSessao {
  nome: string;
  email: string;
  cargo: string;
  avatar: string;
}

function contratoParaPastaArquivo(contrato: ContratoLocacaoCompleto): PastaArquivoContrato {
  return {
    id: contrato.id,
    contratoId: contrato.id,
    numeroOrdem: contrato.numeroOrdem,
    locatarioNome: contrato.locatario?.nome || '',
    statusContrato: contrato.status,
    contratoExcluido: false,
    pastasDigitais: contrato.pastasDigitais || [],
    anexos: contrato.anexos || []
  };
}

function AppConteudo() {
  const { showToast } = useToast();

  const [usuarioLogado, setUsuarioLogado] = useState<UsuarioSessao | null>(() => {
    const savedLocal = localStorage.getItem('rpsec_auth_session');
    if (savedLocal) {
      try {
        return JSON.parse(savedLocal);
      } catch (e) {
        console.error('Falha ao restaurar sessão local:', e);
      }
    }
    const savedSession = sessionStorage.getItem('rpsec_auth_session');
    if (savedSession) {
      try {
        return JSON.parse(savedSession);
      } catch (e) {
        console.error('Falha ao restaurar sessão temporária:', e);
      }
    }
    return null;
  });

  const [clientes, setClientes] = useState<Cliente[]>(() => (isSupabaseConfigured ? [] : INITIAL_CLIENTES));
  const [imoveis, setImoveis] = useState<Imovel[]>(() => (isSupabaseConfigured ? [] : INITIAL_IMOVEIS));
  const [visitas, setVisitas] = useState<VisitaLead[]>(() => (isSupabaseConfigured ? [] : INITIAL_VISITAS));
  const [contratos, setContratos] = useState<ContratoLocacaoCompleto[]>(() => {
    if (isSupabaseConfigured) return [];
    const saved = localStorage.getItem('rpsec_imobi_contratos');
    if (saved !== null) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Falha ao restaurar contratos locais:', e);
      }
    }
    return INITIAL_CONTRATOS;
  });

  const [pastasArquivo, setPastasArquivo] = useState<PastaArquivoContrato[]>(() => {
    if (isSupabaseConfigured) return [];
    const saved = localStorage.getItem('rpsec_imobi_pastas_arquivo');
    if (saved !== null) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Falha ao restaurar pastas de arquivo:', e);
      }
    }
    return contratos.filter(contratoPossuiPastaArquivo).map(contratoParaPastaArquivo);
  });

  const [currentTab, setCurrentTab] = useState<'contratos' | 'comissoes' | 'arquivos' | 'admin'>('contratos');

  const [comissaoMovimentos, setComissaoMovimentos] = useState<ComissaoMovimento[]>(() => {
    if (isSupabaseConfigured) return [];
    const saved = localStorage.getItem('rpsec_imobi_comissao_movimentos');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Falha ao restaurar movimentos de comissão:', e);
      }
    }
    return [];
  });

  const [comissaoFechamentos, setComissaoFechamentos] = useState<ComissaoFechamentoMensal[]>(() => {
    if (isSupabaseConfigured) return [];
    const saved = localStorage.getItem('rpsec_imobi_comissao_fechamentos');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Falha ao restaurar fechamentos de comissão:', e);
      }
    }
    return [];
  });

  const [corretores, setCorretores] = useState<Corretor[]>(() => {
    const saved = localStorage.getItem('rpsec_imobi_corretores');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Falha ao restaurar corretores locais:', e);
      }
    }
    return INITIAL_CORRETORES;
  });

  const [cargos, setCargos] = useState<CargoFuncao[]>(() => carregarCargosDoStorage());

  const [dadosEmpresa, setDadosEmpresa] = useState<DadosImobiliaria>(() => {
    const saved = localStorage.getItem('rpsec_imobi_empresa');
    if (saved) {
      try {
        return { ...DEFAULT_DADOS_EMPRESA, ...JSON.parse(saved) };
      } catch (e) {
        console.error('Falha ao restaurar dados da imobiliária:', e);
      }
    }
    return DEFAULT_DADOS_EMPRESA;
  });

  const [sincronizandoNuvem, setSincronizandoNuvem] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('rpsec_imobi_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('rpsec_imobi_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_contratos', JSON.stringify(contratos));
  }, [contratos]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_pastas_arquivo', JSON.stringify(pastasArquivo));
  }, [pastasArquivo]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_corretores', JSON.stringify(corretores));
  }, [corretores]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_cargos', JSON.stringify(cargos));
  }, [cargos]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_empresa', JSON.stringify(dadosEmpresa));
  }, [dadosEmpresa]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_comissao_movimentos', JSON.stringify(comissaoMovimentos));
  }, [comissaoMovimentos]);

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_comissao_fechamentos', JSON.stringify(comissaoFechamentos));
  }, [comissaoFechamentos]);

  const sincronizarComSupabase = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return;

    setSincronizandoNuvem(true);
    try {
      const dados = await carregarDadosHomologacao();
      if (!dados) return;

      if (dados.empresa) setDadosEmpresa(dados.empresa);
      if (dados.cargos.length > 0) setCargos(dados.cargos);
      if (dados.corretores.length > 0) setCorretores(dados.corretores);
      setContratos(dados.contratos);

      const mapaPastas = new Map<string, PastaArquivoContrato>();
      for (const pasta of dados.pastasArquivo) {
        mapaPastas.set(pasta.id, pasta);
      }
      for (const contrato of dados.contratos) {
        if (contratoPossuiPastaArquivo(contrato) && !mapaPastas.has(contrato.id)) {
          const novaPasta = contratoParaPastaArquivo(contrato);
          mapaPastas.set(contrato.id, novaPasta);
          salvarPastaArquivoSupabase(novaPasta).catch(console.error);
        }
      }
      setPastasArquivo(Array.from(mapaPastas.values()));

      setImoveis(dados.imoveis);
      setClientes(dados.clientes);
      setVisitas(dados.visitas);
      setComissaoMovimentos(dados.comissaoMovimentos);
      setComissaoFechamentos(dados.comissaoFechamentos);
      const debitosDb = await carregarDebitosCatalogoSupabase();
      if (debitosDb.length > 0) setDebitosCatalogo(debitosDb);
    } catch (err) {
      console.error('Falha ao carregar dados do Supabase:', err);
      showToast('Falha ao sincronizar com o banco Supabase. Usando cache local.', 'error');
    } finally {
      setSincronizandoNuvem(false);
    }
  }, [showToast]);

  // Verifica sessão real no Supabase Auth ao carregar e em mudanças de auth
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let ativo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!ativo) return;
      const user = data.session?.user;
      if (!user) {
        localStorage.removeItem('rpsec_auth_session');
        sessionStorage.removeItem('rpsec_auth_session');
        setUsuarioLogado(null);
        return;
      }
      const vinculo = await obterVinculoUsuarioEmpresa(user.id);
      if (!ativo) return;
      setUsuarioLogado((atual) => atual || {
        nome: vinculo?.nome || user.email?.split('@')[0] || 'Usuário',
        email: user.email || '',
        cargo: vinculo?.cargo || 'Equipe',
        avatar: vinculo?.avatar || 'U'
      });
      sincronizarComSupabase();
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem('rpsec_auth_session');
        sessionStorage.removeItem('rpsec_auth_session');
        setUsuarioLogado(null);
      } else if (event === 'SIGNED_IN') {
        sincronizarComSupabase();
      }
    });

    return () => {
      ativo = false;
      authListener.subscription.unsubscribe();
    };
  }, [sincronizarComSupabase]);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut().catch((err) => console.error('Erro ao encerrar sessão Supabase:', err));
    }
    localStorage.removeItem('rpsec_auth_session');
    sessionStorage.removeItem('rpsec_auth_session');
    setUsuarioLogado(null);
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const persistirNaNuvem = (operacao: Promise<void>, contexto: string) => {
    operacao.catch((err) => {
      console.error(`Erro ao sincronizar ${contexto} no Supabase:`, err);
      showToast(`Não foi possível salvar ${contexto} na nuvem. Verifique sua conexão.`, 'error');
    });
  };

  const handleAddImovel = (novo: Imovel) => {
    setImoveis(prev => [novo, ...prev]);
  };

  const handleUpdateImovel = (imovelAtualizado: Imovel) => {
    setImoveis(prev => prev.map(im => im.id === imovelAtualizado.id ? imovelAtualizado : im));
  };

  const handleAddCliente = (novo: Cliente) => {
    setClientes(prev => [novo, ...prev]);
  };

  const handleUpdateImovelStatus = (id: number, status: Imovel['status']) => {
    setImoveis(prev => prev.map(im => im.id === id ? { ...im, status } : im));
  };

  const handleUpdateClienteStatus = (id: string, status: Cliente['statusAtendimento']) => {
    setClientes(prev => prev.map(c => c.id === id ? { ...c, statusAtendimento: status } : c));
  };

  const handleUpdateContrato = (contratoAtualizado: ContratoLocacaoCompleto) => {
    setContratos(prev => prev.map(c => c.id === contratoAtualizado.id ? contratoAtualizado : c));
    persistirNaNuvem(salvarContratoSupabase(contratoAtualizado), `contrato nº ${contratoAtualizado.numeroOrdem}`);

    if (contratoPossuiPastaArquivo(contratoAtualizado)) {
      const pastaSync = contratoParaPastaArquivo(contratoAtualizado);
      setPastasArquivo(prev => {
        const existe = prev.some(p => p.id === pastaSync.id);
        return existe ? prev.map(p => (p.id === pastaSync.id ? pastaSync : p)) : [pastaSync, ...prev];
      });
      persistirNaNuvem(salvarPastaArquivoSupabase(pastaSync), `pasta Contrato #${contratoAtualizado.numeroOrdem}`);
    }
  };

  const handleAddContrato = (novoContrato: ContratoLocacaoCompleto) => {
    setContratos(prev => [novoContrato, ...prev]);
    persistirNaNuvem(salvarContratoSupabase(novoContrato), `novo contrato nº ${novoContrato.numeroOrdem}`);

    if (contratoPossuiPastaArquivo(novoContrato)) {
      const novaPasta = contratoParaPastaArquivo(novoContrato);
      setPastasArquivo(prev => [novaPasta, ...prev.filter(p => p.id !== novaPasta.id)]);
      persistirNaNuvem(salvarPastaArquivoSupabase(novaPasta), `pasta Contrato #${novoContrato.numeroOrdem}`);
    }
  };

  const handleDeleteContrato = (id: string) => {
    const pastaAtual = pastasArquivo.find(p => p.id === id || p.contratoId === id);
    const contratoAlvo = contratos.find(c => c.id === id);

    setContratos(prev => prev.filter(c => c.id !== id));
    persistirNaNuvem(excluirContratoSupabase(id), 'exclusão do contrato');

    // Excluir o contrato NÃO exclui sua pasta em Arquivo; mantém os documentos preservados
    const basePasta =
      pastaAtual ||
      (contratoAlvo && contratoPossuiPastaArquivo(contratoAlvo) ? contratoParaPastaArquivo(contratoAlvo) : null);
    if (basePasta) {
      const pastaPreservada: PastaArquivoContrato = {
        ...basePasta,
        contratoId: null,
        contratoExcluido: true
      };
      setPastasArquivo(prev => {
        const existe = prev.some(p => p.id === pastaPreservada.id);
        return existe ? prev.map(p => (p.id === pastaPreservada.id ? pastaPreservada : p)) : [pastaPreservada, ...prev];
      });
      persistirNaNuvem(salvarPastaArquivoSupabase(pastaPreservada), `preservação da pasta Contrato #${pastaPreservada.numeroOrdem}`);
    }
  };

  const handleUpdatePastaArquivo = (pastaAtualizada: PastaArquivoContrato) => {
    setPastasArquivo(prev => prev.map(p => (p.id === pastaAtualizada.id ? pastaAtualizada : p)));
    persistirNaNuvem(salvarPastaArquivoSupabase(pastaAtualizada), `pasta Contrato #${pastaAtualizada.numeroOrdem}`);

    const contratoVinculado = contratos.find(
      c => c.id === pastaAtualizada.id || (pastaAtualizada.contratoId && c.id === pastaAtualizada.contratoId)
    );
    if (contratoVinculado) {
      const contratoSync: ContratoLocacaoCompleto = {
        ...contratoVinculado,
        pastasDigitais: pastaAtualizada.pastasDigitais,
        anexos: pastaAtualizada.anexos,
        checklistAbertura: {
          ...contratoVinculado.checklistAbertura,
          pastaArquivoCriada: true
        }
      };
      setContratos(prev => prev.map(c => (c.id === contratoSync.id ? contratoSync : c)));
      persistirNaNuvem(salvarContratoSupabase(contratoSync), `contrato nº ${contratoSync.numeroOrdem}`);
    }
  };

  const handleDeletePastaArquivo = (pastaId: string) => {
    setPastasArquivo(prev => prev.filter(p => p.id !== pastaId));
    persistirNaNuvem(excluirPastaArquivoSupabase(pastaId), 'exclusão permanente do diretório');

    const contratoVinculado = contratos.find(c => c.id === pastaId);
    if (contratoVinculado) {
      const contratoLimpo: ContratoLocacaoCompleto = {
        ...contratoVinculado,
        pastasDigitais: [],
        anexos: [],
        checklistAbertura: {
          ...contratoVinculado.checklistAbertura,
          pastaArquivoCriada: false
        }
      };
      setContratos(prev => prev.map(c => (c.id === contratoLimpo.id ? contratoLimpo : c)));
      persistirNaNuvem(salvarContratoSupabase(contratoLimpo), `atualização do contrato nº ${contratoLimpo.numeroOrdem}`);
    }
  };

  const handleAddCorretor = (novo: Corretor) => {
    setCorretores(prev => [novo, ...prev]);
    persistirNaNuvem(salvarCorretorSupabase(novo), `colaborador ${novo.nome}`);
  };

  const handleUpdateCorretor = (corretorAtualizado: Corretor) => {
    setCorretores(prev => prev.map(c => c.id === corretorAtualizado.id ? corretorAtualizado : c));
    persistirNaNuvem(salvarCorretorSupabase(corretorAtualizado), `colaborador ${corretorAtualizado.nome}`);
  };

  const handleDeleteCorretor = (id: string) => {
    setCorretores(prev => prev.filter(c => c.id !== id));
    persistirNaNuvem(excluirCorretorSupabase(id), 'exclusão do colaborador');
  };

  const handleUpdateDadosEmpresa = (novosDados: DadosImobiliaria) => {
    setDadosEmpresa(novosDados);
    persistirNaNuvem(salvarEmpresaSupabase(novosDados), 'dados da imobiliária');
  };

  const handleAddCargo = (cargo: CargoFuncao) => {
    setCargos(prev => [...prev, cargo]);
    persistirNaNuvem(adicionarCargoSupabase(cargo), `cargo ${cargo.nome}`);
  };

  const handleUpdateCargoPerfil = (nomeCargo: string, perfil: PerfilCargo) => {
    setCargos(prev => prev.map(c => c.nome === nomeCargo ? { ...c, perfil } : c));
    persistirNaNuvem(atualizarCargoPerfilSupabase(nomeCargo, perfil), `perfil do cargo ${nomeCargo}`);
  };

  const handleRemoveCargo = (nomeCargo: string) => {
    setCargos(prev => prev.filter(c => c.nome !== nomeCargo));
    persistirNaNuvem(removerCargoSupabase(nomeCargo), `remoção do cargo ${nomeCargo}`);
  };

  const [debitosCatalogo, setDebitosCatalogo] = useState<DebitoCatalogoItem[]>(() => {
    const saved = localStorage.getItem('rpsec_imobi_debitos_catalogo');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('rpsec_imobi_debitos_catalogo', JSON.stringify(debitosCatalogo));
  }, [debitosCatalogo]);

  const handleEnsureDebitoCatalogo = useCallback((descricaoRaw: string) => {
    const descricao = descricaoRaw.trim();
    if (!descricao) return;
    setDebitosCatalogo(prev => {
      const existe = prev.some(d => d.descricao.trim().toLowerCase() === descricao.toLowerCase());
      if (existe) return prev;
      const novo: DebitoCatalogoItem = {
        id: `deb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        descricao
      };
      persistirNaNuvem(salvarDebitoCatalogoSupabase(novo), `cadastro de débito (${descricao})`);
      return [...prev, novo].sort((a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR'));
    });
  }, []);

  const handleUpdateDebitoCatalogo = (item: DebitoCatalogoItem) => {
    const atualizado = { ...item, descricao: item.descricao.trim() };
    if (!atualizado.descricao) return;
    setDebitosCatalogo(prev =>
      prev
        .map(d => (d.id === atualizado.id ? atualizado : d))
        .sort((a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR'))
    );
    persistirNaNuvem(salvarDebitoCatalogoSupabase(atualizado), `edição de débito (${atualizado.descricao})`);
  };

  const handleDeleteDebitoCatalogo = (id: string) => {
    setDebitosCatalogo(prev => prev.filter(d => d.id !== id));
    persistirNaNuvem(excluirDebitoCatalogoSupabase(id), 'exclusão de débito');
  };

  const handleSaveMovimentoComissao = (movimento: ComissaoMovimento) => {
    setComissaoMovimentos(prev => {
      const existe = prev.some(m => m.id === movimento.id);
      return existe ? prev.map(m => (m.id === movimento.id ? movimento : m)) : [movimento, ...prev];
    });
    persistirNaNuvem(salvarComissaoMovimentoSupabase(movimento), `lançamento de comissão (${movimento.descricao})`);
  };

  const handleDeleteMovimentoComissao = (id: string) => {
    setComissaoMovimentos(prev => prev.filter(m => m.id !== id));
    persistirNaNuvem(excluirComissaoMovimentoSupabase(id), 'exclusão do lançamento de comissão');
  };

  const handleSaveFechamentoComissao = (fechamento: ComissaoFechamentoMensal) => {
    setComissaoFechamentos(prev => {
      const existe = prev.some(
        f =>
          f.id === fechamento.id ||
          (f.competencia === fechamento.competencia &&
            f.corretorNome.toLowerCase() === fechamento.corretorNome.toLowerCase())
      );
      return existe
        ? prev.map(f =>
            f.id === fechamento.id ||
            (f.competencia === fechamento.competencia &&
              f.corretorNome.toLowerCase() === fechamento.corretorNome.toLowerCase())
              ? fechamento
              : f
          )
        : [fechamento, ...prev];
    });
    persistirNaNuvem(salvarComissaoFechamentoSupabase(fechamento), `fechamento de comissão (${fechamento.competencia})`);
  };

  if (!usuarioLogado) {
    return (
      <LoginView
        onLoginSuccess={(sessao) => {
          setUsuarioLogado(sessao);
          sincronizarComSupabase();
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] dark:bg-[#0D1014] text-[#141619] dark:text-[#F1F3F5] flex flex-col transition-colors duration-200">
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        totalCorretores={corretores.length}
        totalPastasArquivo={pastasArquivo.length}
        totalComissoesPendentes={contratos.filter(contratoTemComissaoPendente).length}
        usuarioLogado={usuarioLogado}
        onLogout={handleLogout}
        dadosEmpresa={dadosEmpresa}
      />

      {sincronizandoNuvem && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-900/50 px-4 py-1.5 text-center text-xs font-medium text-emerald-800 dark:text-emerald-300">
          Sincronizando dados com o banco de homologação Supabase...
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentTab === 'contratos' && (
          <DesktopView
            clientes={clientes}
            imoveis={imoveis}
            visitas={visitas}
            contratos={contratos}
            corretores={corretores}
            debitosCatalogo={debitosCatalogo}
            onEnsureDebitoCatalogo={handleEnsureDebitoCatalogo}
            onAddImovel={handleAddImovel}
            onAddCliente={handleAddCliente}
            onUpdateImovelStatus={handleUpdateImovelStatus}
            onUpdateClienteStatus={handleUpdateClienteStatus}
            onUpdateImovel={handleUpdateImovel}
            onUpdateContrato={handleUpdateContrato}
            onAddContrato={handleAddContrato}
            onDeleteContrato={handleDeleteContrato}
          />
        )}

        {currentTab === 'comissoes' && (
          <FechamentoComissoesView
            contratos={contratos}
            corretores={corretores}
            movimentos={comissaoMovimentos}
            fechamentos={comissaoFechamentos}
            dadosEmpresa={dadosEmpresa}
            onUpdateContrato={handleUpdateContrato}
            onSaveMovimento={handleSaveMovimentoComissao}
            onDeleteMovimento={handleDeleteMovimentoComissao}
            onSaveFechamento={handleSaveFechamentoComissao}
          />
        )}

        {currentTab === 'arquivos' && (
          <ExploradorArquivosView
            pastasArquivo={pastasArquivo}
            totalContratosSemPasta={contratos.filter(c => !pastasArquivo.some(p => p.id === c.id) && !contratoPossuiPastaArquivo(c)).length}
            onUpdatePastaArquivo={handleUpdatePastaArquivo}
            onDeletePastaArquivo={handleDeletePastaArquivo}
          />
        )}

        {currentTab === 'admin' && (
          <AdminView
            corretores={corretores}
            contratos={contratos}
            dadosEmpresa={dadosEmpresa}
            cargosExternos={cargos}
            onAddCargo={handleAddCargo}
            onUpdateCargoPerfil={handleUpdateCargoPerfil}
            onRemoveCargo={handleRemoveCargo}
            onUpdateDadosEmpresa={handleUpdateDadosEmpresa}
            onAddCorretor={handleAddCorretor}
            onUpdateCorretor={handleUpdateCorretor}
            onDeleteCorretor={handleDeleteCorretor}
            debitosCatalogo={debitosCatalogo}
            onAddDebitoCatalogo={handleEnsureDebitoCatalogo}
            onUpdateDebitoCatalogo={handleUpdateDebitoCatalogo}
            onDeleteDebitoCatalogo={handleDeleteDebitoCatalogo}
          />
        )}
      </main>

      <footer className="border-t border-[#E2DFD7] dark:border-[#252B37] bg-white dark:bg-[#151921] py-4 px-4 sm:px-6 text-xs text-[#525866] dark:text-slate-400 transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 font-medium">
            <span>© {new Date().getFullYear()} {dadosEmpresa.nomeFantasia} (CRECI {dadosEmpresa.creci})</span>
            <span className="hidden sm:inline text-[#E2DFD7] dark:text-[#252B37]">|</span>
            <span>{dadosEmpresa.cidade} — Plantão {dadosEmpresa.telefone}</span>
            {isSupabaseConfigured && (
              <>
                <span className="hidden sm:inline text-[#E2DFD7] dark:text-[#252B37]">|</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Base Supabase (Homologação)</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span>Desenvolvido por</span>
            <strong className="text-[#141619] dark:text-slate-200 font-semibold">RPsecti Soluções Inteligentes</strong>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AppConteudo />
    </ToastProvider>
  );
}

export default App;
