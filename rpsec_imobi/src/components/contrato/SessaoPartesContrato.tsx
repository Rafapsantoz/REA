import React, { useState } from 'react';
import {
  Building,
  Users,
  Heart,
  Plus,
  Trash2,
  Mail,
  Phone,
  FileText,
  DollarSign,
  MessageSquare,
  Copy,
  Download,
  AlertCircle,
  CheckCircle2,
  Briefcase,
  Globe,
  Shield
} from 'lucide-react';
import {
  ChecklistAbertura,
  ConjugeDados,
  ContratoLocacaoCompleto,
  FormaRecebimento,
  PessoaJuridicaDados,
  SocioEmpresa,
  TipoPessoa
} from '../../types';
import {
  checarEmail,
  checarTelefone,
  maskCep,
  maskCnpj,
  maskCpf,
  maskRg,
  maskTelefone
} from '../../utils/masks';
import { buscarEnderecoPorCep } from '../../utils/cep';
import {
  abrirWhatsAppComMensagem,
  gerarMensagemWhatsAppFiador,
  gerarMensagemWhatsAppInteressado,
  gerarMensagemWhatsAppProprietario,
  parsearRespostaWhatsApp
} from '../../utils/whatsappFicha';
import { HistoricoCpfAlert } from './HistoricoCpfAlert';
import { useToast } from '../Toast';

interface SessaoPartesContratoProps {
  contrato: ContratoLocacaoCompleto;
  onChangeContrato: (atualizado: ContratoLocacaoCompleto) => void;
  onSalvarAgora?: (atualizado: ContratoLocacaoCompleto) => void;
  extraLocatarioSlot?: React.ReactNode;
}

const VALIDACAO_INPUT_CLASS = (status: 'vazio' | 'valido' | 'invalido') =>
  status === 'invalido'
    ? 'border-amber-500 dark:border-amber-500 focus:border-amber-600'
    : 'border-slate-200 dark:border-slate-700 focus:border-rose-500';

const BadgeChecagem: React.FC<{ tipo: 'telefone' | 'email'; valor?: string }> = ({ tipo, valor }) => {
  const status = tipo === 'telefone' ? checarTelefone(valor) : checarEmail(valor);
  if (status === 'vazio') return null;
  if (status === 'valido') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3 h-3" />
        OK
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
      <AlertCircle className="w-3 h-3" />
      {tipo === 'telefone' ? 'Incompleto' : 'E-mail inválido'}
    </span>
  );
};

export const SessaoPartesContrato: React.FC<SessaoPartesContratoProps> = ({
  contrato,
  onChangeContrato,
  onSalvarAgora,
  extraLocatarioSlot
}) => {
  const { showToast } = useToast();

  // Painéis retráteis de WhatsApp / Importação por parte
  const [painelWpp, setPainelWpp] = useState<null | {
    alvo: 'interessado' | 'proprietario' | 'fiador';
    modo: 'enviar' | 'colar';
    somenteFaltando: boolean;
    textoColado: string;
    textoEditado: string | null;
  }>(null);

  const preencherPorCep = async (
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

  const atualizarChecklist = (patch: Partial<ChecklistAbertura>) => {
    onChangeContrato({
      ...contrato,
      checklistAbertura: { ...contrato.checklistAbertura, ...patch }
    });
  };

  const atualizarLocatario = (patch: Partial<ContratoLocacaoCompleto['locatario']>) => {
    const proximo = { ...contrato.locatario, ...patch };
    const proximoChecklist = { ...contrato.checklistAbertura };
    if (patch.estadoCivil) {
      proximoChecklist.estadoCivilTipo = patch.estadoCivil;
    }
    onChangeContrato({
      ...contrato,
      locatario: proximo,
      checklistAbertura: proximoChecklist
    });
  };

  const atualizarConjugeLocatario = (patch: Partial<ConjugeDados>) => {
    const atual = contrato.locatario.conjuge || {
      nome: '',
      cpf: '',
      mesmoEnderecoTitular: true
    };
    atualizarLocatario({ conjuge: { ...atual, ...patch } });
  };

  const atualizarLocador = (patch: Partial<ContratoLocacaoCompleto['locador']>) => {
    onChangeContrato({
      ...contrato,
      locador: { ...contrato.locador, ...patch }
    });
  };

  const atualizarConjugeLocador = (patch: Partial<ConjugeDados>) => {
    const atual = contrato.locador.conjuge || {
      nome: '',
      cpf: '',
      mesmoEnderecoTitular: true,
      regimeBens: 'Comunhão Parcial de Bens'
    };
    atualizarLocador({ conjuge: { ...atual, ...patch } });
  };

  const atualizarEmpresa = (
    parte: 'locatario' | 'locador',
    patch: Partial<PessoaJuridicaDados>
  ) => {
    const atualParte = contrato[parte];
    const atualEmpresa: PessoaJuridicaDados = atualParte.empresa || {
      razaoSocial: '',
      cnpj: '',
      ie: '',
      im: '',
      endereco: '',
      complemento: '',
      bairro: '',
      cidade: '',
      cep: '',
      telefone: '',
      email: '',
      site: '',
      socios: []
    };
    const proximaEmpresa = { ...atualEmpresa, ...patch };
    if (parte === 'locatario') {
      atualizarLocatario({
        empresa: proximaEmpresa,
        nome: proximaEmpresa.razaoSocial || contrato.locatario.nome
      });
    } else {
      atualizarLocador({
        empresa: proximaEmpresa,
        nome: proximaEmpresa.razaoSocial || contrato.locador.nome
      });
    }
  };

  const adicionarSocio = (parte: 'locatario' | 'locador') => {
    const atualSocios = contrato[parte].empresa?.socios || [];
    const novoSocio: SocioEmpresa = {
      id: `soc_${Date.now()}`,
      nome: '',
      cpf: '',
      rg: '',
      profissao: '',
      telefone: '',
      email: ''
    };
    atualizarEmpresa(parte, { socios: [...atualSocios, novoSocio] });
  };

  const atualizarSocio = (parte: 'locatario' | 'locador', socioId: string, patch: Partial<SocioEmpresa>) => {
    const atualSocios = contrato[parte].empresa?.socios || [];
    atualizarEmpresa(parte, {
      socios: atualSocios.map(s => (s.id === socioId ? { ...s, ...patch } : s))
    });
  };

  const removerSocio = (parte: 'locatario' | 'locador', socioId: string) => {
    const atualSocios = contrato[parte].empresa?.socios || [];
    atualizarEmpresa(parte, {
      socios: atualSocios.filter(s => s.id !== socioId)
    });
  };

  const handleAdicionarCoLocatario = () => {
    const atual = contrato.locatariosAdicionais || [];
    onChangeContrato({
      ...contrato,
      locatariosAdicionais: [
        ...atual,
        { id: `loc_${Date.now()}`, nome: '', cpf: '', rg: '', profissao: '', telefone: '', email: '' }
      ]
    });
  };

  const handleAtualizarCoLocatario = (id: string, field: string, value: string | number) => {
    const atual = contrato.locatariosAdicionais || [];
    onChangeContrato({
      ...contrato,
      locatariosAdicionais: atual.map(l => (l.id === id ? { ...l, [field]: value } : l))
    });
  };

  const handleRemoverCoLocatario = (id: string) => {
    const atual = contrato.locatariosAdicionais || [];
    onChangeContrato({
      ...contrato,
      locatariosAdicionais: atual.filter(l => l.id !== id)
    });
  };

  const mensagemAutomatica = (() => {
    if (!painelWpp) return '';
    if (painelWpp.alvo === 'interessado') {
      return gerarMensagemWhatsAppInteressado(contrato, painelWpp.somenteFaltando);
    }
    if (painelWpp.alvo === 'proprietario') {
      return gerarMensagemWhatsAppProprietario(contrato, painelWpp.somenteFaltando);
    }
    return gerarMensagemWhatsAppFiador(contrato);
  })();

  const mensagemSalva = (() => {
    if (!painelWpp) return undefined;
    if (painelWpp.alvo === 'interessado') {
      return contrato.checklistAbertura.whatsappMensagemInteressado;
    }
    if (painelWpp.alvo === 'proprietario') {
      return contrato.checklistAbertura.whatsappMensagemProprietario;
    }
    return undefined;
  })();

  const mensagemGerada =
    painelWpp?.textoEditado !== null && painelWpp?.textoEditado !== undefined
      ? painelWpp.textoEditado
      : mensagemSalva || mensagemAutomatica;

  const handleSalvarTextoWpp = () => {
    if (!painelWpp) return;
    const campo =
      painelWpp.alvo === 'interessado'
        ? { whatsappMensagemInteressado: mensagemGerada }
        : painelWpp.alvo === 'proprietario'
          ? { whatsappMensagemProprietario: mensagemGerada }
          : null;

    const contratoAtualizado: ContratoLocacaoCompleto = campo
      ? {
          ...contrato,
          checklistAbertura: {
            ...contrato.checklistAbertura,
            ...campo
          }
        }
      : contrato;

    onChangeContrato(contratoAtualizado);
    if (onSalvarAgora) {
      onSalvarAgora(contratoAtualizado);
    } else {
      showToast('Alterações do WhatsApp aplicadas. Clique em "Salvar alterações" para gravar.', 'success');
    }
  };

  const handleCopiarMensagem = () => {
    navigator.clipboard.writeText(mensagemGerada);
    showToast('Ficha copiada para enviar no WhatsApp.', 'success');
  };

  const handleAbrirWhatsApp = () => {
    const fone =
      painelWpp?.alvo === 'interessado'
        ? contrato.locatario.telefone
        : painelWpp?.alvo === 'proprietario'
          ? contrato.locador.telefone
          : '';
    if (!abrirWhatsAppComMensagem(fone, mensagemGerada)) {
      navigator.clipboard.writeText(mensagemGerada);
      showToast('Telefone não preenchido ou incompleto — texto copiado para a área de transferência.', 'info');
    }
  };

  const handleImportarResposta = () => {
    if (!painelWpp || !painelWpp.textoColado.trim()) {
      showToast('Cole a resposta recebida no WhatsApp antes de importar.', 'error');
      return;
    }
    const parsed = parsearRespostaWhatsApp(painelWpp.textoColado);
    if (parsed.camposPreenchidos === 0) {
      showToast('Nenhum campo reconhecido. Verifique se manteve os rótulos (ex.: NOME:, CPF:).', 'error');
      return;
    }

    if (painelWpp.alvo === 'interessado') {
      const t = parsed.titular;
      const ecNorm = (t.estadoCivil || '').toLowerCase();
      const ecVal: ContratoLocacaoCompleto['locatario']['estadoCivil'] =
        ecNorm.includes('casad')
          ? 'casado'
          : ecNorm.includes('divor')
            ? 'divorciado'
            : ecNorm.includes('viuv') || ecNorm.includes('viúv')
              ? 'viuvo'
              : contrato.locatario.estadoCivil;

      const patchLoc: Partial<ContratoLocacaoCompleto['locatario']> = {
        ...(t.nome ? { nome: t.nome } : {}),
        ...(t.profissao ? { profissao: t.profissao } : {}),
        ...(t.estadoCivil ? { estadoCivil: ecVal } : {}),
        ...(t.rendaEstimada !== undefined ? { rendaEstimada: t.rendaEstimada } : {}),
        ...(t.cpf ? { cpf: t.cpf } : {}),
        ...(t.rg ? { rg: t.rg } : {}),
        ...(t.enderecoCorrespondencia ? { enderecoCorrespondencia: t.enderecoCorrespondencia } : {}),
        ...(t.bairro ? { bairro: t.bairro } : {}),
        ...(t.cidade ? { cidade: t.cidade } : {}),
        ...(t.cep ? { cep: t.cep } : {}),
        ...(t.telefone ? { telefone: t.telefone } : {}),
        ...(t.email ? { email: t.email } : {})
      };
      if (parsed.conjuge) {
        patchLoc.conjuge = {
          ...(contrato.locatario.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true }),
          ...parsed.conjuge
        };
      }
      atualizarLocatario(patchLoc);
    } else if (painelWpp.alvo === 'proprietario') {
      const t = parsed.titular;
      const patchLocador: Partial<ContratoLocacaoCompleto['locador']> = {
        ...(t.nome ? { nome: t.nome } : {}),
        ...(t.profissao ? { profissao: t.profissao } : {}),
        ...(t.estadoCivil ? { estadoCivil: t.estadoCivil } : {}),
        ...(t.cpf ? { cpf: t.cpf } : {}),
        ...(t.rg ? { rg: t.rg } : {}),
        ...(t.enderecoCorrespondencia ? { enderecoCorrespondencia: t.enderecoCorrespondencia } : {}),
        ...(t.bairro ? { bairro: t.bairro } : {}),
        ...(t.cidade ? { cidade: t.cidade } : {}),
        ...(t.cep ? { cep: t.cep } : {}),
        ...(t.telefone ? { telefone: t.telefone } : {}),
        ...(t.email ? { email: t.email } : {}),
        ...(t.formaRecebimento ? { formaRecebimento: t.formaRecebimento } : {}),
        ...(t.dadosBancariosPix ? { dadosBancariosPix: t.dadosBancariosPix } : {})
      };
      if (parsed.conjuge) {
        patchLocador.conjuge = {
          ...(contrato.locador.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true }),
          ...parsed.conjuge
        };
      }
      atualizarLocador(patchLocador);
    } else if (painelWpp.alvo === 'fiador') {
      const t = parsed.titular;
      const ecNorm = (t.estadoCivil || '').toLowerCase();
      const ecVal: 'solteiro' | 'casado' | 'divorciado' | 'viuvo' | undefined = ecNorm.includes('casad')
        ? 'casado'
        : ecNorm.includes('divor')
          ? 'divorciado'
          : ecNorm.includes('viuv') || ecNorm.includes('viúv')
            ? 'viuvo'
            : ecNorm.includes('solteir')
              ? 'solteiro'
              : undefined;
      const atualFiador = contrato.checklistAbertura.garantidoresDetalhes?.fiador || {
        quem: '',
        conferido: Boolean(contrato.checklistAbertura.analiseGarantidor),
        obs: ''
      };
      const proximoFiador = {
        ...atualFiador,
        ...(t.nome ? { quem: t.nome } : {}),
        ...(t.profissao ? { profissao: t.profissao } : {}),
        ...(ecVal ? { estadoCivil: ecVal } : {}),
        ...(t.rendaEstimada !== undefined ? { rendaEstimada: t.rendaEstimada } : {}),
        ...(t.cpf ? { cpf: t.cpf } : {}),
        ...(t.rg ? { rg: t.rg } : {}),
        ...(t.enderecoCorrespondencia ? { endereco: t.enderecoCorrespondencia } : {}),
        ...(t.bairro ? { bairro: t.bairro } : {}),
        ...(t.cidade ? { cidade: t.cidade } : {}),
        ...(t.cep ? { cep: t.cep } : {}),
        ...(t.telefone ? { telefone: t.telefone } : {}),
        ...(t.email ? { email: t.email } : {}),
        ...(t.imovelGarantiaEndereco ? { imovelGarantiaEndereco: t.imovelGarantiaEndereco } : {}),
        ...(t.matriculaImovelGarantia ? { matriculaOuReferencia: t.matriculaImovelGarantia } : {}),
        ...(parsed.conjuge
          ? {
              possuiConjuge: true,
              conjuge: {
                ...(atualFiador.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true }),
                ...parsed.conjuge
              }
            }
          : {})
      };
      atualizarChecklist({
        garantidoresDetalhes: {
          ...(contrato.checklistAbertura.garantidoresDetalhes || {}),
          fiador: proximoFiador
        }
      });
    }

    showToast(
      parsed.camposPreenchidos === 1
        ? '1 campo preenchido automaticamente.'
        : `${parsed.camposPreenchidos} campos preenchidos automaticamente.`,
      'success'
    );
    setPainelWpp(null);
  };

  const renderBlocoPj = (parte: 'locatario' | 'locador') => {
    const emp = contrato[parte].empresa || {
      razaoSocial: '',
      cnpj: '',
      endereco: '',
      telefone: '',
      email: '',
      socios: []
    };
    const socios = emp.socios || [];

    return (
      <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            Dados da Pessoa Jurídica (Empresa)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Razão Social *</label>
            <input
              type="text"
              placeholder="Nome empresarial completo"
              value={emp.razaoSocial || ''}
              onChange={(e) => atualizarEmpresa(parte, { razaoSocial: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">CNPJ *</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={18}
              placeholder="00.000.000/0000-00"
              value={emp.cnpj || ''}
              onChange={(e) => atualizarEmpresa(parte, { cnpj: maskCnpj(e.target.value) })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Inscrição Estadual (IE)</label>
            <input
              type="text"
              placeholder="Isento ou número IE"
              value={emp.ie || ''}
              onChange={(e) => atualizarEmpresa(parte, { ie: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Inscrição Municipal (IM)</label>
            <input
              type="text"
              placeholder="Número IM"
              value={emp.im || ''}
              onChange={(e) => atualizarEmpresa(parte, { im: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5 flex items-center gap-1">
              <Globe className="w-3 h-3 text-slate-400" />
              <span>Site</span>
            </label>
            <input
              type="text"
              placeholder="https://empresa.com.br"
              value={emp.site || ''}
              onChange={(e) => atualizarEmpresa(parte, { site: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">CEP</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={9}
              placeholder="00000-000"
              value={emp.cep || ''}
              onChange={(e) => {
                const val = maskCep(e.target.value);
                atualizarEmpresa(parte, { cep: val });
                preencherPorCep(val, (end) =>
                  atualizarEmpresa(parte, {
                    cep: end.cep,
                    endereco: end.endereco || emp.endereco,
                    bairro: end.bairro || emp.bairro,
                    cidade: end.cidade || emp.cidade
                  })
                );
              }}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Endereço da empresa</label>
            <input
              type="text"
              placeholder="Rua, Avenida..."
              value={emp.endereco || ''}
              onChange={(e) => atualizarEmpresa(parte, { endereco: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Nº</label>
            <input
              type="text"
              placeholder="Nº"
              value={emp.numero || ''}
              onChange={(e) => atualizarEmpresa(parte, { numero: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Complemento</label>
            <input
              type="text"
              placeholder="Sala ou galpão"
              value={emp.complemento || ''}
              onChange={(e) => atualizarEmpresa(parte, { complemento: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Bairro</label>
            <input
              type="text"
              value={emp.bairro || ''}
              onChange={(e) => atualizarEmpresa(parte, { bairro: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Cidade</label>
            <input
              type="text"
              value={emp.cidade || ''}
              onChange={(e) => atualizarEmpresa(parte, { cidade: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              <span>Telefone</span>
              <BadgeChecagem tipo="telefone" valor={emp.telefone} />
            </label>
            <input
              type="tel"
              maxLength={15}
              placeholder="(00) 00000-0000"
              value={emp.telefone || ''}
              onChange={(e) => atualizarEmpresa(parte, { telefone: maskTelefone(e.target.value) })}
              className={`w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(emp.telefone))}`}
            />
          </div>
          <div>
            <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
              <span>E-mail</span>
              <BadgeChecagem tipo="email" valor={emp.email} />
            </label>
            <input
              type="email"
              placeholder="contato@empresa.com.br"
              value={emp.email || ''}
              onChange={(e) => atualizarEmpresa(parte, { email: e.target.value })}
              className={`w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border ${VALIDACAO_INPUT_CLASS(checarEmail(emp.email))}`}
            />
          </div>
        </div>

        {/* Bloco de Sócios / Representantes Legais */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Sócios e representantes legais ({socios.length})
            </span>
            <button
              type="button"
              onClick={() => adicionarSocio(parte)}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar sócio</span>
            </button>
          </div>

          {socios.length === 0 ? (
            <p className="text-[11px] text-slate-400 italic">
              Clique em "Adicionar sócio" para registrar os dados do sócio administrador responsável pela assinatura.
            </p>
          ) : (
            socios.map((s, idx) => (
              <div key={s.id} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {idx + 1}º sócio ou representante
                  </span>
                  <button
                    type="button"
                    onClick={() => removerSocio(parte, s.id)}
                    className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remover
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Nome completo do sócio *"
                    value={s.nome}
                    onChange={(e) => atualizarSocio(parte, s.id, { nome: e.target.value })}
                    className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="CPF"
                    value={s.cpf}
                    onChange={(e) => atualizarSocio(parte, s.id, { cpf: maskCpf(e.target.value) })}
                    className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="RG / CIN"
                    value={s.rg || ''}
                    onChange={(e) => atualizarSocio(parte, s.id, { rg: maskRg(e.target.value) })}
                    className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                  <input
                    type="text"
                    placeholder="Profissão"
                    value={s.profissao || ''}
                    onChange={(e) => atualizarSocio(parte, s.id, { profissao: e.target.value })}
                    className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="tel"
                    maxLength={15}
                    placeholder="Telefone"
                    value={s.telefone}
                    onChange={(e) => atualizarSocio(parte, s.id, { telefone: maskTelefone(e.target.value) })}
                    className={`text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(s.telefone))}`}
                  />
                  <input
                    type="email"
                    placeholder="E-mail"
                    value={s.email || ''}
                    onChange={(e) => atualizarSocio(parte, s.id, { email: e.target.value })}
                    className={`text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border ${VALIDACAO_INPUT_CLASS(checarEmail(s.email))}`}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  const renderPainelWpp = (alvo: 'interessado' | 'proprietario' | 'fiador') => {
    if (!painelWpp || painelWpp.alvo !== alvo) return null;

    return (
      <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/70 space-y-3 animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
              {painelWpp.modo === 'enviar'
                ? `Solicitar dados via WhatsApp (${alvo === 'interessado' ? '1º Interessado' : alvo === 'proprietario' ? '2º Proprietário' : '3º Fiador'})`
                : 'Colar resposta do WhatsApp para auto-preencher'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {painelWpp.modo === 'enviar' && alvo !== 'fiador' && (
              <label className="flex items-center gap-1.5 text-xs font-medium text-emerald-900 dark:text-emerald-200 mr-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={painelWpp.somenteFaltando}
                  onChange={(e) =>
                    setPainelWpp({ ...painelWpp, somenteFaltando: e.target.checked, textoEditado: null })
                  }
                  className="rounded text-emerald-600"
                />
                <span>Pedir somente o que falta</span>
              </label>
            )}
            <button
              type="button"
              onClick={() => setPainelWpp(null)}
              className="text-xs px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>

        {painelWpp.modo === 'enviar' ? (
          <>
            <textarea
              rows={7}
              value={mensagemGerada}
              onChange={(e) => setPainelWpp({ ...painelWpp, textoEditado: e.target.value })}
              className="w-full text-xs font-mono p-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-slate-800 dark:text-slate-200 focus:border-emerald-500 outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPainelWpp({ ...painelWpp, textoEditado: mensagemAutomatica })}
                className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
              >
                Atualizar texto com dados do formulário
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSalvarTextoWpp}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 text-white text-xs font-semibold cursor-pointer"
                >
                  Salvar alterações
                </button>
                <button
                  type="button"
                  onClick={handleCopiarMensagem}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 cursor-pointer hover:bg-emerald-100/50"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar texto</span>
                </button>
                <button
                  type="button"
                  onClick={handleAbrirWhatsApp}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Abrir WhatsApp</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <textarea
              rows={6}
              placeholder="Cole aqui a mensagem que o cliente respondeu no WhatsApp (ex.: NOME: Maria..., CPF: 123..., CEP: ...)"
              value={painelWpp.textoColado}
              onChange={(e) => setPainelWpp({ ...painelWpp, textoColado: e.target.value })}
              className="w-full text-xs p-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-slate-800 dark:text-slate-200"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleImportarResposta}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Aplicar dados nos campos</span>
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const locadorCasado = Boolean(contrato.locador.conjuge);

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* SESSÃO 1: 1º WHATSAPP - INTERESSADO (LOCATÁRIO), CÔNJUGE, DOCS, RENDA & CRÉDITO */}
      {/* ===================================================================== */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                1. Interessado, documentos, renda e análise de crédito
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                1º na ordem de solicitação WhatsApp • Pessoa Física ou Jurídica + cônjuge + co-locatários
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setPainelWpp({ alvo: 'interessado', modo: 'enviar', somenteFaltando: true, textoColado: '', textoEditado: null })
              }
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp Interessado</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setPainelWpp({ alvo: 'interessado', modo: 'colar', somenteFaltando: false, textoColado: '', textoEditado: null })
              }
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Colar resposta</span>
            </button>
            <button
              type="button"
              onClick={handleAdicionarCoLocatario}
              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar co-locatário</span>
            </button>
          </div>
        </div>

        {renderPainelWpp('interessado')}

        {/* Seletor Pessoa Física / Jurídica */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
              1º Locatário (Titular Principal)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(contrato.locatario.tipoPessoa || 'fisica') === 'fisica' && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(contrato.locatario.conjuge)}
                    onChange={(e) =>
                      atualizarLocatario({
                        conjuge: e.target.checked
                          ? contrato.locatario.conjuge || { nome: '', cpf: '', mesmoEnderecoTitular: true }
                          : undefined
                      })
                    }
                    className="rounded text-indigo-600 w-3.5 h-3.5"
                  />
                  <Heart className={`w-3.5 h-3.5 ${contrato.locatario.conjuge ? 'text-rose-500 fill-rose-500' : 'text-slate-400'}`} />
                  <span>Possui Cônjuge</span>
                </label>
              )}
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-950 p-0.5 border border-slate-200 dark:border-slate-800">
                {(['fisica', 'juridica'] as TipoPessoa[]).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => atualizarLocatario({ tipoPessoa: tp })}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      (contrato.locatario.tipoPessoa || 'fisica') === tp
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tp === 'fisica' ? 'Pessoa Física' : 'Pessoa Jurídica (Empresa)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(contrato.locatario.tipoPessoa || 'fisica') === 'juridica' ? (
            renderBlocoPj('locatario')
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Nome do Interessado</label>
                  <input
                    type="text"
                    value={contrato.locatario.nome}
                    onChange={(e) => atualizarLocatario({ nome: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Profissão</label>
                  <input
                    type="text"
                    placeholder="Ex.: Comerciante"
                    value={contrato.locatario.profissao || ''}
                    onChange={(e) => atualizarLocatario({ profissao: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Estado Civil</label>
                  <select
                    value={contrato.locatario.estadoCivil}
                    onChange={(e) =>
                      atualizarLocatario({
                        estadoCivil: e.target.value as ContratoLocacaoCompleto['locatario']['estadoCivil']
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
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
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Renda Estimada (R$)</label>
                  <input
                    type="number"
                    value={contrato.locatario.rendaEstimada || ''}
                    onChange={(e) => atualizarLocatario({ rendaEstimada: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">CPF</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    value={contrato.locatario.cpf}
                    onChange={(e) => atualizarLocatario({ cpf: maskCpf(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">RG</label>
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="RG / CIN (qualquer UF)"
                    value={contrato.locatario.rg}
                    onChange={(e) => atualizarLocatario({ rg: maskRg(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    <span>Telefone</span>
                    <BadgeChecagem tipo="telefone" valor={contrato.locatario.telefone} />
                  </label>
                  <input
                    type="tel"
                    maxLength={15}
                    placeholder="(00) 00000-0000"
                    value={contrato.locatario.telefone}
                    onChange={(e) => atualizarLocatario({ telefone: maskTelefone(e.target.value) })}
                    className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(contrato.locatario.telefone))}`}
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    <span>E-mail</span>
                    <BadgeChecagem tipo="email" valor={contrato.locatario.email} />
                  </label>
                  <input
                    type="email"
                    placeholder="email@exemplo.com"
                    value={contrato.locatario.email}
                    onChange={(e) => atualizarLocatario({ email: e.target.value })}
                    className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border ${VALIDACAO_INPUT_CLASS(checarEmail(contrato.locatario.email))}`}
                  />
                </div>
              </div>

              <HistoricoCpfAlert cpf={contrato.locatario.cpf} />

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">CEP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="00000-000"
                    value={contrato.locatario.cep || ''}
                    onChange={(e) => {
                      const val = maskCep(e.target.value);
                      atualizarLocatario({ cep: val });
                      preencherPorCep(val, (end) =>
                        atualizarLocatario({
                          cep: end.cep,
                          enderecoCorrespondencia: end.endereco || contrato.locatario.enderecoCorrespondencia,
                          bairro: end.bairro || contrato.locatario.bairro,
                          cidade: end.cidade || contrato.locatario.cidade
                        })
                      );
                    }}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Endereço para Correspondência</label>
                  <input
                    type="text"
                    placeholder="Rua, avenida..."
                    value={contrato.locatario.enderecoCorrespondencia || ''}
                    onChange={(e) => atualizarLocatario({ enderecoCorrespondencia: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Nº</label>
                  <input
                    type="text"
                    placeholder="Nº"
                    value={contrato.locatario.numero || ''}
                    onChange={(e) => atualizarLocatario({ numero: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Complemento</label>
                  <input
                    type="text"
                    placeholder="Apto, bloco..."
                    value={contrato.locatario.complemento || ''}
                    onChange={(e) => atualizarLocatario({ complemento: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Bairro</label>
                  <input
                    type="text"
                    value={contrato.locatario.bairro || ''}
                    onChange={(e) => atualizarLocatario({ bairro: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Cidade</label>
                  <input
                    type="text"
                    value={contrato.locatario.cidade || ''}
                    onChange={(e) => atualizarLocatario({ cidade: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              {/* Cônjuge do Locatário (apenas se flag Possui Cônjuge marcada) */}
              {Boolean(contrato.locatario.conjuge) && (
                <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-200 dark:border-indigo-900/60 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                      Dados do Cônjuge do Locatário
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.locatario.conjuge?.mesmoEnderecoTitular ?? true}
                        onChange={(e) => atualizarConjugeLocatario({ mesmoEnderecoTitular: e.target.checked })}
                        className="rounded text-indigo-600"
                      />
                      <span>Mesmo endereço do titular</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Nome do Cônjuge *"
                        value={contrato.locatario.conjuge?.nome || ''}
                        onChange={(e) => atualizarConjugeLocatario({ nome: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Profissão"
                      value={contrato.locatario.conjuge?.profissao || ''}
                      onChange={(e) => atualizarConjugeLocatario({ profissao: e.target.value })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                    />
                    <input
                      type="number"
                      placeholder="Renda Estimada (R$)"
                      value={contrato.locatario.conjuge?.rendaEstimada || ''}
                      onChange={(e) => atualizarConjugeLocatario({ rendaEstimada: Number(e.target.value) })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="CPF do Cônjuge"
                      value={contrato.locatario.conjuge?.cpf || ''}
                      onChange={(e) => atualizarConjugeLocatario({ cpf: maskCpf(e.target.value) })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      placeholder="RG / CIN do Cônjuge"
                      value={contrato.locatario.conjuge?.rg || ''}
                      onChange={(e) => atualizarConjugeLocatario({ rg: maskRg(e.target.value) })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                    />
                    <input
                      type="tel"
                      maxLength={15}
                      placeholder="Telefone"
                      value={contrato.locatario.conjuge?.telefone || ''}
                      onChange={(e) => atualizarConjugeLocatario({ telefone: maskTelefone(e.target.value) })}
                      className={`text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(contrato.locatario.conjuge?.telefone))}`}
                    />
                    <input
                      type="email"
                      placeholder="E-mail"
                      value={contrato.locatario.conjuge?.email || ''}
                      onChange={(e) => atualizarConjugeLocatario({ email: e.target.value })}
                      className={`text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border ${VALIDACAO_INPUT_CLASS(checarEmail(contrato.locatario.conjuge?.email))}`}
                    />
                  </div>

                  {contrato.locatario.conjuge?.mesmoEnderecoTitular === false && (
                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                      <input
                        type="text"
                        maxLength={9}
                        placeholder="CEP"
                        value={contrato.locatario.conjuge?.cep || ''}
                        onChange={(e) => {
                          const val = maskCep(e.target.value);
                          atualizarConjugeLocatario({ cep: val });
                          preencherPorCep(val, (end) =>
                            atualizarConjugeLocatario({
                              cep: end.cep,
                              endereco: end.endereco || contrato.locatario.conjuge?.endereco,
                              bairro: end.bairro || contrato.locatario.conjuge?.bairro,
                              cidade: end.cidade || contrato.locatario.conjuge?.cidade
                            })
                          );
                        }}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                      />
                      <input
                        type="text"
                        placeholder="Endereço"
                        value={contrato.locatario.conjuge?.endereco || ''}
                        onChange={(e) => atualizarConjugeLocatario({ endereco: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Nº"
                        value={contrato.locatario.conjuge?.numero || ''}
                        onChange={(e) => atualizarConjugeLocatario({ numero: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Complemento"
                        value={contrato.locatario.conjuge?.complemento || ''}
                        onChange={(e) => atualizarConjugeLocatario({ complemento: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Bairro"
                        value={contrato.locatario.conjuge?.bairro || ''}
                        onChange={(e) => atualizarConjugeLocatario({ bairro: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Cidade"
                        value={contrato.locatario.conjuge?.cidade || ''}
                        onChange={(e) => atualizarConjugeLocatario({ cidade: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Co-locatários adicionais */}
          {(contrato.locatariosAdicionais || []).map((loc, idx) => (
            <div key={loc.id} className="p-3 bg-indigo-50/40 dark:bg-indigo-950/20 rounded-xl border border-indigo-200 dark:border-indigo-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {idx + 2}º Locatário (Co-inquilino)
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoverCoLocatario(loc.id)}
                  className="text-rose-600 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  placeholder="Nome Completo *"
                  value={loc.nome}
                  onChange={(e) => handleAtualizarCoLocatario(loc.id, 'nome', e.target.value)}
                  className="sm:col-span-2 text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80"
                />
                <input
                  type="text"
                  maxLength={14}
                  placeholder="CPF"
                  value={loc.cpf}
                  onChange={(e) => handleAtualizarCoLocatario(loc.id, 'cpf', maskCpf(e.target.value))}
                  className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/80 tabular-nums"
                />
                <input
                  type="tel"
                  maxLength={15}
                  placeholder="Telefone"
                  value={loc.telefone}
                  onChange={(e) => handleAtualizarCoLocatario(loc.id, 'telefone', maskTelefone(e.target.value))}
                  className={`text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(loc.telefone))}`}
                />
                <input
                  type="email"
                  placeholder="E-mail"
                  value={loc.email || ''}
                  onChange={(e) => handleAtualizarCoLocatario(loc.id, 'email', e.target.value)}
                  className={`text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border ${VALIDACAO_INPUT_CLASS(checarEmail(loc.email))}`}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Documentação + Renda + Análise de Crédito do Locatário em sequência */}
        <div id="pendencia-doc-locatario" className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 transition-all">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Documentação, renda e análise de crédito do interessado
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contrato.checklistAbertura.docLocatario}
                onChange={(e) => atualizarChecklist({ docLocatario: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">RG/CPF ou CNH</span>
                <span className="text-slate-500 text-[11px]">Cópia legível do interessado</span>
              </div>
            </label>

            <label className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contrato.checklistAbertura.comprovanteEndereco}
                onChange={(e) => atualizarChecklist({ comprovanteEndereco: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Comp. Endereço Atualizado</span>
                <span className="text-slate-500 text-[11px]">Conta de consumo recente</span>
              </div>
            </label>

            <label className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contrato.checklistAbertura.certidaoEstadoCivil}
                onChange={(e) => atualizarChecklist({ certidaoEstadoCivil: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Comprovante de Estado Civil</span>
                <span className="text-slate-500 text-[11px]">
                  {contrato.locatario.estadoCivil === 'solteiro' && 'Certidão de Nascimento'}
                  {contrato.locatario.estadoCivil === 'casado' && 'Certidão de Casamento'}
                  {contrato.locatario.estadoCivil === 'divorciado' && 'Casamento c/ Averbação de Divórcio'}
                  {contrato.locatario.estadoCivil === 'viuvo' && 'Casamento e Averbação de Óbito'}
                </span>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {/* Comprovação de Renda */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                  Comprovação de Renda
                </span>
                <div className="flex flex-wrap gap-1">
                  {([
                    { id: 'holerite', label: '3 Holerites' },
                    { id: 'ctps', label: 'CTPS + PIS' },
                    { id: 'irpf', label: 'IRPF' },
                    { id: 'fgts', label: 'Extrato FGTS' },
                    { id: 'renda_informal', label: 'Renda Informal (6 ext.)' }
                  ] as const).map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => atualizarChecklist({ comprovacaoRendaTipo: op.id })}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                        contrato.checklistAbertura.comprovacaoRendaTipo === op.id
                          ? 'bg-rose-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={contrato.checklistAbertura.comprovacaoRenda}
                  onChange={(e) => atualizarChecklist({ comprovacaoRenda: e.target.checked })}
                  className="rounded text-rose-600 w-4 h-4"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  {contrato.checklistAbertura.comprovacaoRendaTipo === 'holerite' && '3 últimos holerites conferidos'}
                  {contrato.checklistAbertura.comprovacaoRendaTipo === 'ctps' && 'CTPS (foto, identificação, todos contratos e PIS) conferida'}
                  {contrato.checklistAbertura.comprovacaoRendaTipo === 'irpf' && 'IRPF (recibo de entrega e todas páginas) conferido'}
                  {contrato.checklistAbertura.comprovacaoRendaTipo === 'fgts' && 'Extrato do FGTS conferido'}
                  {contrato.checklistAbertura.comprovacaoRendaTipo === 'renda_informal' && 'Renda informal: 6 últimos extratos de conta corrente conferidos'}
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={Boolean(contrato.checklistAbertura.comprovacaoRendaExtratoFgts)}
                    onChange={(e) => atualizarChecklist({ comprovacaoRendaExtratoFgts: e.target.checked })}
                    className="rounded text-rose-600 w-3.5 h-3.5"
                  />
                  <span>Extrato FGTS (se utilizar)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={Boolean(contrato.checklistAbertura.comprovacaoRendaInformalExtratos)}
                    onChange={(e) => atualizarChecklist({ comprovacaoRendaInformalExtratos: e.target.checked })}
                    className="rounded text-rose-600 w-3.5 h-3.5"
                  />
                  <span>6 últimos extratos c/c (renda informal)</span>
                </label>
              </div>
            </div>

            {/* Análise de Crédito em sequência */}
            <div id="pendencia-analise-credito" className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Análise de Crédito (Sequência)
                </span>
                <select
                  value={contrato.checklistAbertura.analiseCreditoStatus}
                  onChange={(e) =>
                    atualizarChecklist({
                      analiseCreditoStatus: e.target.value as ChecklistAbertura['analiseCreditoStatus']
                    })
                  }
                  className="text-xs p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <option value="aprovado">Aprovado</option>
                  <option value="ressalvas">Aprovado com ressalvas</option>
                  <option value="em_analise">Em análise</option>
                  <option value="reprovado">Reprovado</option>
                </select>
              </div>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500">Score de Crédito:</span>
                <input
                  type="number"
                  value={contrato.checklistAbertura.analiseCreditoScore}
                  onChange={(e) => atualizarChecklist({ analiseCreditoScore: Number(e.target.value) })}
                  className="w-24 text-xs p-1 text-right font-bold rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>
          </div>

          {extraLocatarioSlot}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SESSÃO 2: 2º WHATSAPP - PROPRIETÁRIO (LOCADOR), CÔNJUGE, DOCS & RECEBIMENTO */}
      {/* ===================================================================== */}
      <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                2. Proprietário, cônjuge, documentos e recebimento
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                2º na ordem de solicitação WhatsApp • PF ou PJ (c/ sócio) + documentos + forma de recebimento
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setPainelWpp({ alvo: 'proprietario', modo: 'enviar', somenteFaltando: true, textoColado: '', textoEditado: null })
              }
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp Proprietário</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setPainelWpp({ alvo: 'proprietario', modo: 'colar', somenteFaltando: false, textoColado: '', textoEditado: null })
              }
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Colar resposta</span>
            </button>

            {((contrato.checklistAbertura.tiposGarantidor && contrato.checklistAbertura.tiposGarantidor.includes('fiador')) ||
              contrato.checklistAbertura.tipoGarantidor === 'fiador') && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setPainelWpp({ alvo: 'fiador', modo: 'enviar', somenteFaltando: false, textoColado: '', textoEditado: null })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>WhatsApp Fiador (3º)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPainelWpp({ alvo: 'fiador', modo: 'colar', somenteFaltando: false, textoColado: '', textoEditado: null })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Colar Fiador</span>
                </button>
              </>
            )}
          </div>
        </div>

        {renderPainelWpp('proprietario')}
        {renderPainelWpp('fiador')}

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-950 p-0.5 border border-slate-200 dark:border-slate-800">
              {(['fisica', 'juridica'] as TipoPessoa[]).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => atualizarLocador({ tipoPessoa: tp })}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    (contrato.locador.tipoPessoa || 'fisica') === tp
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tp === 'fisica' ? 'Pessoa Física' : 'Pessoa Jurídica (Empresa)'}
                </button>
              ))}
            </div>

            {(contrato.locador.tipoPessoa || 'fisica') === 'fisica' && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={!!contrato.locador.conjuge}
                  onChange={(e) =>
                    atualizarLocador({
                      conjuge: e.target.checked
                        ? contrato.locador.conjuge || {
                            nome: '',
                            cpf: '',
                            mesmoEnderecoTitular: true,
                            regimeBens: 'Comunhão Parcial de Bens'
                          }
                        : undefined
                    })
                  }
                  className="rounded text-rose-600 w-3.5 h-3.5"
                />
                <Heart className={`w-3.5 h-3.5 ${contrato.locador.conjuge ? 'text-rose-500 fill-rose-500' : 'text-slate-400'}`} />
                <span>Possui Cônjuge</span>
              </label>
            )}
          </div>

          {(contrato.locador.tipoPessoa || 'fisica') === 'juridica' ? (
            renderBlocoPj('locador')
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Nome do Proprietário</label>
                  <input
                    type="text"
                    value={contrato.locador.nome}
                    onChange={(e) => atualizarLocador({ nome: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Profissão</label>
                  <input
                    type="text"
                    placeholder="Ex.: Empresário"
                    value={contrato.locador.profissao || ''}
                    onChange={(e) => atualizarLocador({ profissao: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Estado Civil</label>
                  <select
                    value={contrato.locador.estadoCivil || 'Solteiro(a)'}
                    onChange={(e) => atualizarLocador({ estadoCivil: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="Solteiro(a)">Solteiro</option>
                    <option value="Casado(a)">Casado</option>
                    <option value="Divorciado(a)">Divorciado</option>
                    <option value="Viúvo(a)">Viúvo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">CPF</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    value={contrato.locador.cpf}
                    onChange={(e) => atualizarLocador({ cpf: maskCpf(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">RG</label>
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="RG / CIN (qualquer UF)"
                    value={contrato.locador.rg}
                    onChange={(e) => atualizarLocador({ rg: maskRg(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    <span>Telefone</span>
                    <BadgeChecagem tipo="telefone" valor={contrato.locador.telefone} />
                  </label>
                  <input
                    type="tel"
                    maxLength={15}
                    placeholder="(00) 00000-0000"
                    value={contrato.locador.telefone}
                    onChange={(e) => atualizarLocador({ telefone: maskTelefone(e.target.value) })}
                    className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(contrato.locador.telefone))}`}
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    <span>E-mail</span>
                    <BadgeChecagem tipo="email" valor={contrato.locador.email} />
                  </label>
                  <input
                    type="email"
                    placeholder="email@exemplo.com"
                    value={contrato.locador.email}
                    onChange={(e) => atualizarLocador({ email: e.target.value })}
                    className={`w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border ${VALIDACAO_INPUT_CLASS(checarEmail(contrato.locador.email))}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">CEP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="00000-000"
                    value={contrato.locador.cep || ''}
                    onChange={(e) => {
                      const val = maskCep(e.target.value);
                      atualizarLocador({ cep: val });
                      preencherPorCep(val, (end) =>
                        atualizarLocador({
                          cep: end.cep,
                          enderecoCorrespondencia: end.endereco || contrato.locador.enderecoCorrespondencia,
                          bairro: end.bairro || contrato.locador.bairro,
                          cidade: end.cidade || contrato.locador.cidade
                        })
                      );
                    }}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Endereço para Correspondência</label>
                  <input
                    type="text"
                    placeholder="Rua, avenida..."
                    value={contrato.locador.enderecoCorrespondencia || ''}
                    onChange={(e) => atualizarLocador({ enderecoCorrespondencia: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Nº</label>
                  <input
                    type="text"
                    placeholder="Nº"
                    value={contrato.locador.numero || ''}
                    onChange={(e) => atualizarLocador({ numero: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Complemento</label>
                  <input
                    type="text"
                    placeholder="Apto, bloco..."
                    value={contrato.locador.complemento || ''}
                    onChange={(e) => atualizarLocador({ complemento: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Bairro</label>
                  <input
                    type="text"
                    value={contrato.locador.bairro || ''}
                    onChange={(e) => atualizarLocador({ bairro: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">Cidade</label>
                  <input
                    type="text"
                    value={contrato.locador.cidade || ''}
                    onChange={(e) => atualizarLocador({ cidade: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              {/* Cônjuge do Locador */}
              {locadorCasado && contrato.locador.conjuge && (
                <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/20 rounded-xl border border-rose-200 dark:border-rose-900/60 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400 fill-rose-600 dark:fill-rose-400" />
                      <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                        Dados do cônjuge do proprietário
                      </span>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contrato.locador.conjuge.mesmoEnderecoTitular ?? true}
                        onChange={(e) => atualizarConjugeLocador({ mesmoEnderecoTitular: e.target.checked })}
                        className="rounded text-rose-600"
                      />
                      <span>Mesmo endereço do proprietário</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Nome Completo do Cônjuge *"
                        value={contrato.locador.conjuge.nome || ''}
                        onChange={(e) => atualizarConjugeLocador({ nome: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 font-medium"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Profissão"
                      value={contrato.locador.conjuge.profissao || ''}
                      onChange={(e) => atualizarConjugeLocador({ profissao: e.target.value })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                    />
                    <select
                      value={contrato.locador.conjuge.regimeBens || 'Comunhão Parcial de Bens'}
                      onChange={(e) => atualizarConjugeLocador({ regimeBens: e.target.value })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                    >
                      <option value="Comunhão Parcial de Bens">Comunhão Parcial de Bens</option>
                      <option value="Comunhão Universal de Bens">Comunhão Universal de Bens</option>
                      <option value="Separação Total de Bens">Separação Total de Bens</option>
                      <option value="Participação Final nos Aquestos">Participação Final nos Aquestos</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="CPF"
                      value={contrato.locador.conjuge.cpf || ''}
                      onChange={(e) => atualizarConjugeLocador({ cpf: maskCpf(e.target.value) })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 tabular-nums"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      placeholder="RG / CIN"
                      value={contrato.locador.conjuge.rg || ''}
                      onChange={(e) => atualizarConjugeLocador({ rg: maskRg(e.target.value) })}
                      className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 tabular-nums"
                    />
                    <input
                      type="tel"
                      maxLength={15}
                      placeholder="Telefone"
                      value={contrato.locador.conjuge.telefone || ''}
                      onChange={(e) => atualizarConjugeLocador({ telefone: maskTelefone(e.target.value) })}
                      className={`text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border tabular-nums ${VALIDACAO_INPUT_CLASS(checarTelefone(contrato.locador.conjuge.telefone))}`}
                    />
                    <input
                      type="email"
                      placeholder="E-mail"
                      value={contrato.locador.conjuge.email || ''}
                      onChange={(e) => atualizarConjugeLocador({ email: e.target.value })}
                      className={`text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border ${VALIDACAO_INPUT_CLASS(checarEmail(contrato.locador.conjuge.email))}`}
                    />
                  </div>

                  {contrato.locador.conjuge.mesmoEnderecoTitular === false && (
                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                      <input
                        type="text"
                        maxLength={9}
                        placeholder="CEP"
                        value={contrato.locador.conjuge.cep || ''}
                        onChange={(e) => {
                          const val = maskCep(e.target.value);
                          atualizarConjugeLocador({ cep: val });
                          preencherPorCep(val, (end) =>
                            atualizarConjugeLocador({
                              cep: end.cep,
                              endereco: end.endereco || contrato.locador.conjuge?.endereco,
                              bairro: end.bairro || contrato.locador.conjuge?.bairro,
                              cidade: end.cidade || contrato.locador.conjuge?.cidade
                            })
                          );
                        }}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 tabular-nums"
                      />
                      <input
                        type="text"
                        placeholder="Endereço"
                        value={contrato.locador.conjuge.endereco || ''}
                        onChange={(e) => atualizarConjugeLocador({ endereco: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Nº"
                        value={contrato.locador.conjuge.numero || ''}
                        onChange={(e) => atualizarConjugeLocador({ numero: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Complemento"
                        value={contrato.locador.conjuge.complemento || ''}
                        onChange={(e) => atualizarConjugeLocador({ complemento: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Bairro"
                        value={contrato.locador.conjuge.bairro || ''}
                        onChange={(e) => atualizarConjugeLocador({ bairro: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                      />
                      <input
                        type="text"
                        placeholder="Cidade"
                        value={contrato.locador.conjuge.cidade || ''}
                        onChange={(e) => atualizarConjugeLocador({ cidade: e.target.value })}
                        className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80"
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Cópias de Documentos do Proprietário + Forma de Recebimento dos Aluguéis */}
        <div id="pendencia-doc-locador" className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 transition-all">
          <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Cópias de documentos e forma de recebimento do proprietário
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <label className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={contrato.checklistAbertura.docLocador}
                onChange={(e) => atualizarChecklist({ docLocador: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">RG/CPF ou CNH</span>
            </label>

            <label className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={Boolean(contrato.checklistAbertura.docLocadorCompEnd)}
                onChange={(e) => atualizarChecklist({ docLocadorCompEnd: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">Comp. de Endereço</span>
            </label>

            <label className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={Boolean(contrato.checklistAbertura.docLocadorIptu)}
                onChange={(e) => atualizarChecklist({ docLocadorIptu: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">IPTU do Imóvel</span>
            </label>

            <label className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={Boolean(contrato.checklistAbertura.docLocadorEscritura)}
                onChange={(e) => atualizarChecklist({ docLocadorEscritura: e.target.checked })}
                className="rounded text-rose-600 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">Certidão ou escritura</span>
            </label>
          </div>

          {/* Forma de Recebimento */}
          <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Forma de recebimento dos aluguéis
              </span>
              <div className="inline-flex rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-800">
                {([
                  { id: 'pix', label: 'PIX' },
                  { id: 'dinheiro', label: 'Dinheiro' },
                  { id: 'ted', label: 'TED' }
                ] as { id: FormaRecebimento; label: string }[]).map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => atualizarLocador({ formaRecebimento: op.id })}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      (contrato.locador.formaRecebimento || 'pix') === op.id
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>

            {(contrato.locador.formaRecebimento || 'pix') === 'pix' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    Chave PIX
                  </label>
                  <input
                    type="text"
                    placeholder="CPF, E-mail, Telefone ou Chave Aleatória"
                    value={contrato.locador.dadosBancariosPix || ''}
                    onChange={(e) => atualizarLocador({ dadosBancariosPix: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    Nome do beneficiário
                  </label>
                  <input
                    type="text"
                    placeholder="Nome de quem receberá"
                    value={contrato.locador.beneficiario || ''}
                    onChange={(e) => atualizarLocador({ beneficiario: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            )}

            {contrato.locador.formaRecebimento === 'ted' && (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <select
                  aria-label="Tipo de conta"
                  value={contrato.locador.dadosBancariosTed?.tipoConta || 'corrente'}
                  onChange={(e) =>
                    atualizarLocador({
                      dadosBancariosTed: {
                        ...(contrato.locador.dadosBancariosTed || {}),
                        tipoConta: e.target.value as 'corrente' | 'poupanca'
                      }
                    })
                  }
                  className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="corrente">Conta Corrente</option>
                  <option value="poupanca">Conta Poupança</option>
                </select>
                <input
                  type="text"
                  placeholder="Banco"
                  value={contrato.locador.dadosBancariosTed?.banco || ''}
                  onChange={(e) =>
                    atualizarLocador({
                      dadosBancariosTed: { ...(contrato.locador.dadosBancariosTed || {}), banco: e.target.value }
                    })
                  }
                  className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="text"
                  placeholder="Agência"
                  value={contrato.locador.dadosBancariosTed?.agencia || ''}
                  onChange={(e) =>
                    atualizarLocador({
                      dadosBancariosTed: { ...(contrato.locador.dadosBancariosTed || {}), agencia: e.target.value }
                    })
                  }
                  className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
                <input
                  type="text"
                  placeholder="Conta"
                  value={contrato.locador.dadosBancariosTed?.conta || ''}
                  onChange={(e) =>
                    atualizarLocador({
                      dadosBancariosTed: { ...(contrato.locador.dadosBancariosTed || {}), conta: e.target.value }
                    })
                  }
                  className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
                <input
                  type="text"
                  placeholder="Nome do beneficiário"
                  value={
                    contrato.locador.dadosBancariosTed?.beneficiario ??
                    contrato.locador.dadosBancariosTed?.titular ??
                    contrato.locador.beneficiario ??
                    ''
                  }
                  onChange={(e) =>
                    atualizarLocador({
                      beneficiario: e.target.value,
                      dadosBancariosTed: {
                        ...(contrato.locador.dadosBancariosTed || {}),
                        titular: e.target.value,
                        beneficiario: e.target.value
                      }
                    })
                  }
                  className="text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
