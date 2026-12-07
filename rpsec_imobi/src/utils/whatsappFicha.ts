import { ContratoLocacaoCompleto, FormaRecebimento } from '../types';
import { maskCep, maskCnpj, maskCpf, maskRg, maskTelefone } from './masks';

export function gerarMensagemWhatsAppInteressado(
  contrato: ContratoLocacaoCompleto,
  somenteFaltando: boolean
): string {
  const loc = contrato.locatario;
  const c = contrato.checklistAbertura;
  const faltando: string[] = [];

  if (loc.tipoPessoa === 'juridica') {
    const emp = loc.empresa;
    const camposPj: Array<[string, string | undefined]> = [
      ['RAZÃO SOCIAL', emp?.razaoSocial],
      ['CNPJ', emp?.cnpj],
      ['IE', emp?.ie],
      ['IM', emp?.im],
      ['ENDEREÇO', emp?.endereco],
      ['COMPLEMENTO', emp?.complemento],
      ['BAIRRO', emp?.bairro],
      ['CIDADE', emp?.cidade],
      ['CEP', emp?.cep],
      ['TELEFONE', emp?.telefone],
      ['E-MAIL', emp?.email],
      ['SITE', emp?.site]
    ];
    for (const [label, val] of camposPj) {
      if (!somenteFaltando || !val?.trim()) faltando.push(`${label}:`);
    }
    const linhas = [
      'DADOS DO INTERESSADO (PESSOA JURÍDICA) — PREENCHA POR GENTILEZA:',
      '',
      ...faltando,
      '',
      'DADOS DO SÓCIO / REPRESENTANTE LEGAL:',
      'NOME:',
      'PROFISSÃO:',
      'CPF:',
      'RG:',
      'TELEFONE:',
      'E-MAIL:'
    ];
    return linhas.join('\n');
  }

  const camposPf: Array<[string, string | number | undefined]> = [
    ['NOME DO INTERESSADO', loc.nome],
    ['PROFISSÃO', loc.profissao],
    ['ESTADO CIVIL', loc.estadoCivil],
    ['RENDA ESTIMADA', loc.rendaEstimada ? String(loc.rendaEstimada) : ''],
    ['CPF', loc.cpf],
    ['RG', loc.rg],
    ['END PARA CORRESPONDENCIA', loc.enderecoCorrespondencia],
    ['BAIRRO', loc.bairro],
    ['CIDADE', loc.cidade],
    ['CEP', loc.cep],
    ['TELEFONE', loc.telefone],
    ['E-MAIL', loc.email]
  ];

  for (const [label, val] of camposPf) {
    const vazio = val === undefined || val === null || String(val).trim() === '';
    if (!somenteFaltando || vazio) {
      faltando.push(`${label}:`);
    }
  }

  const docs: string[] = [];
  if (!somenteFaltando || !c.docLocatario) docs.push('. RG/CPF ou CNH');
  if (!somenteFaltando || !c.comprovanteEndereco) docs.push('. COMP. DE END. ATUALIZADO');

  const docsEstadoCivil: string[] = [];
  if (!somenteFaltando || !c.certidaoEstadoCivil) {
    docsEstadoCivil.push(
      '. CERTIDÃO DE NASCIMENTO - se solteiro',
      '. CERTIDÃO DE CASAMENTO - se casado',
      '. CERTIDÃO DE CASAMENTO COM AVERBAÇÃO DE DIVÓRCIO - se divorciado',
      '. CERTIDÃO DE CASAMENTO E AVERBAÇÃO DE ÓBITO - se viúvo'
    );
  }

  const docsRenda: string[] = [];
  if (!somenteFaltando || !c.comprovacaoRenda) {
    docsRenda.push(
      '. HOLERITE ATUAL - (3 últimos)',
      '. CARTEIRA DE TRABALHO - pagina foto, identificação, e todos os contratos de trabalho, PIS.',
      '. EXTRATO DO FGTS - se for utilizar',
      '. DECLARAÇÃO DO IMPOSTO DE RENDA - IRPF recibo de entrega e todas as páginas enviadas a Receita.',
      'Obs: No Caso de renda informal, apresentar os 6 últimos extratos de conta corrente'
    );
  }

  const linhas: string[] = [];
  if (faltando.length > 0) {
    linhas.push(...faltando, '');
  }

  const precisaConjuge = loc.estadoCivil === 'casado' || !somenteFaltando;
  if (precisaConjuge) {
    const conj = loc.conjuge;
    const camposConj: Array<[string, string | number | undefined]> = [
      ['NOME', conj?.nome],
      ['PROFISSÃO', conj?.profissao],
      ['RENDA ESTIMADA', conj?.rendaEstimada ? String(conj.rendaEstimada) : ''],
      ['CPF', conj?.cpf],
      ['RG', conj?.rg],
      ['END', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.endereco],
      ['BAIRRO', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.bairro],
      ['CIDADE', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.cidade],
      ['CEP', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.cep],
      ['TELEFONE', conj?.telefone],
      ['E-MAIL', conj?.email]
    ];
    const faltandoConj = camposConj
      .filter(([, v]) => !somenteFaltando || !v || String(v).trim() === '')
      .map(([l]) => `${l}:`);

    if (faltandoConj.length > 0) {
      linhas.push('Obs: se for casado preciso dos dados do cônjuge', ...faltandoConj, '');
    }
  }

  if (docs.length > 0 || docsEstadoCivil.length > 0 || docsRenda.length > 0) {
    linhas.push('COPIAS');
    if (docs.length > 0) linhas.push('-> documentos:', ...docs);
    if (docsEstadoCivil.length > 0) linhas.push('-> Comprovante de Estado Civil:', ...docsEstadoCivil);
    if (docsRenda.length > 0) linhas.push('-> Comprovações de Renda:', ...docsRenda);
  }

  return linhas.join('\n').trim();
}

export function gerarMensagemWhatsAppProprietario(
  contrato: ContratoLocacaoCompleto,
  somenteFaltando: boolean
): string {
  const locador = contrato.locador;
  const c = contrato.checklistAbertura;
  const faltando: string[] = [];

  if (locador.tipoPessoa === 'juridica') {
    const emp = locador.empresa;
    const camposPj: Array<[string, string | undefined]> = [
      ['RAZÃO SOCIAL', emp?.razaoSocial],
      ['CNPJ', emp?.cnpj],
      ['IE', emp?.ie],
      ['IM', emp?.im],
      ['ENDEREÇO', emp?.endereco],
      ['COMPLEMENTO', emp?.complemento],
      ['BAIRRO', emp?.bairro],
      ['CIDADE', emp?.cidade],
      ['CEP', emp?.cep],
      ['TELEFONE', emp?.telefone],
      ['E-MAIL', emp?.email],
      ['SITE', emp?.site]
    ];
    for (const [label, val] of camposPj) {
      if (!somenteFaltando || !val?.trim()) faltando.push(`${label}:`);
    }
    return [
      'Os documentos que vou precisar para cadastro e elaboração de contratos (PROPRIETÁRIO PJ):',
      '',
      'PREENCHA TODOS CAMPOS POR GENTILEZA',
      '',
      ...faltando,
      '',
      'DADOS DO SÓCIO / REPRESENTANTE:',
      'NOME:',
      'PROFISSÃO:',
      'CPF:',
      'RG:',
      'TELEFONE:',
      'E-MAIL:',
      '',
      '. FORMA DE RECEBIMENTOS DOS ALUGUERES:',
      '(  ) PIX   (  ) DINHEIRO  (  ) TED'
    ].join('\n');
  }

  const camposPf: Array<[string, string | undefined]> = [
    ['NOME PROPRIETÁRIO', locador.nome],
    ['PROFISSÃO', locador.profissao],
    ['ESTADO CIVIL', locador.estadoCivil],
    ['CPF', locador.cpf],
    ['RG', locador.rg],
    ['END PARA CORRESPONDENCIA', locador.enderecoCorrespondencia],
    ['BAIRRO', locador.bairro],
    ['CIDADE', locador.cidade],
    ['CEP', locador.cep],
    ['TELEFONE', locador.telefone],
    ['E-MAIL', locador.email]
  ];

  for (const [label, val] of camposPf) {
    if (!somenteFaltando || !val?.trim()) faltando.push(`${label}:`);
  }

  const linhas = [
    'Os documentos que vou precisar para cadastro e elaboração de contratos são:',
    '',
    'PREENCHA TODOS CAMPOS POR GENTILEZA',
    ''
  ];

  if (faltando.length > 0) {
    linhas.push(...faltando, '');
  }

  const isCasado = (locador.estadoCivil || '').toLowerCase().includes('casad') || Boolean(locador.conjuge);
  if (isCasado || !somenteFaltando) {
    const conj = locador.conjuge;
    const camposConj: Array<[string, string | undefined]> = [
      ['NOME', conj?.nome],
      ['PROFISSÃO', conj?.profissao],
      ['CPF', conj?.cpf],
      ['RG', conj?.rg],
      ['END', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.endereco],
      ['BAIRRO', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.bairro],
      ['CIDADE', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.cidade],
      ['CEP', conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.cep],
      ['TELEFONE', conj?.telefone],
      ['E-MAIL', conj?.email]
    ];
    const faltandoConj = camposConj
      .filter(([, v]) => !somenteFaltando || !v?.trim())
      .map(([l]) => `${l}:`);

    if (faltandoConj.length > 0) {
      linhas.push('Obs: se for casado preciso dos dados do cônjuge', '', 'DADOS CÔNJUGE', ...faltandoConj, '');
    }
  }

  const docs: string[] = [];
  if (!somenteFaltando || !c.docLocador) docs.push('. RG/CPF ou CNH');
  if (!somenteFaltando || !c.docLocadorCompEnd) docs.push('. COMP. END.');
  if (!somenteFaltando || !c.docLocadorIptu) docs.push('. IPTU (se for o proprietário)');
  if (!somenteFaltando || !c.docLocadorEscritura) docs.push('. CERTIDÃO ESCRITURA DO IMÓVEL (caso necessário)');

  linhas.push('CÓPIAS DOS DOCUMENTOS', ...docs);
  if (!somenteFaltando || !locador.formaRecebimento) {
    linhas.push('. FORMA DE RECEBIMENTOS DOS ALUGUERES:', '(  ) PIX   (  ) DINHEIRO  (  ) TED');
  }
  linhas.push('', 'CERTIFIQUE-SE DE TER PREENCHIDO TODOS OS CAMPOS POR GENTILEZA');

  return linhas.join('\n').trim();
}

export function gerarMensagemWhatsAppFiador(contrato: ContratoLocacaoCompleto): string {
  const det = contrato.checklistAbertura.garantidoresDetalhes?.fiador;
  const conj = det?.conjuge;
  return [
    `DADOS DO FIADOR — CONTRATO Nº ${contrato.numeroOrdem}`,
    '',
    'Para trabalhar com fiador, precisarei das seguintes informações:',
    '',
    'PREENCHA TODOS CAMPOS POR GENTILEZA',
    '',
    `NOME DO FIADOR: ${det?.quem || ''}`.trimEnd(),
    `PROFISSÃO: ${det?.profissao || ''}`.trimEnd(),
    `ESTADO CIVIL: ${det?.estadoCivil || ''}`.trimEnd(),
    `RENDA ESTIMADA: ${det?.rendaEstimada ? String(det.rendaEstimada) : ''}`.trimEnd(),
    `CPF: ${det?.cpf || ''}`.trimEnd(),
    `RG: ${det?.rg || ''}`.trimEnd(),
    `END FIXO: ${det?.endereco || ''}`.trimEnd(),
    `BAIRRO: ${det?.bairro || ''}`.trimEnd(),
    `CIDADE: ${det?.cidade || ''}`.trimEnd(),
    `CEP: ${det?.cep || ''}`.trimEnd(),
    `TELEFONE: ${det?.telefone || ''}`.trimEnd(),
    `E-MAIL: ${det?.email || ''}`.trimEnd(),
    '',
    'Obs: se for casado preciso dos dados do cônjuge',
    '',
    'DADOS DO CÔNJUGE',
    `NOME: ${conj?.nome || ''}`.trimEnd(),
    `PROFISSÃO: ${conj?.profissao || ''}`.trimEnd(),
    `RENDA ESTIMADA: ${conj?.rendaEstimada ? String(conj.rendaEstimada) : ''}`.trimEnd(),
    `CPF: ${conj?.cpf || ''}`.trimEnd(),
    `RG: ${conj?.rg || ''}`.trimEnd(),
    `END: ${conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.endereco || ''}`.trimEnd(),
    `BAIRRO: ${conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.bairro || ''}`.trimEnd(),
    `CIDADE: ${conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.cidade || ''}`.trimEnd(),
    `CEP: ${conj?.mesmoEnderecoTitular ? 'MESMO' : conj?.cep || ''}`.trimEnd(),
    `TELEFONE: ${conj?.telefone || ''}`.trimEnd(),
    `E-MAIL: ${conj?.email || ''}`.trimEnd(),
    '',
    'CÓPIAS DOS DOCUMENTOS:',
    '. RG/CPF ou CNH',
    '. COMP. DE END. ATUALIZADO',
    '',
    '-> Comprovante de Estado Civil:',
    '. CERTIDÃO DE NASCIMENTO - se solteiro',
    '. CERTIDÃO DE CASAMENTO - se casado',
    '. CERTIDÃO DE CASAMENTO COM AVERBAÇÃO DE DIVORCIO - se divorciado',
    '. CERTIDÃO DE CASAMENTO E AVERBAÇÃO DE ÓBITO - se viúvo',
    '',
    '-> Comprovações de Renda:',
    '. HOLERITE ATUAL - (3 últimos)',
    '. I.R.P.F de ambos se for casado',
    '',
    '-> IMÓVEL COMO GARANTIA:',
    `. Endereço do imóvel dado como garantia: ${det?.imovelGarantiaEndereco || ''}`.trimEnd(),
    `. Matricula atualizada do imóvel: ${det?.matriculaOuReferencia || ''}`.trimEnd(),
    '',
    'CERTIFIQUE-SE DE TER PREENCHIDO TODOS OS CAMPOS POR GENTILEZA'
  ].join('\n');
}

export function gerarMensagemWhatsAppTestemunhas(contrato: ContratoLocacaoCompleto): string {
  const t1 = contrato.testemunhas[0];
  const t2 = contrato.testemunhas[1];
  return [
    `DADOS DAS TESTEMUNHAS — CONTRATO Nº ${contrato.numeroOrdem}`,
    '',
    `Nome primeira testemunha: ${t1?.nome || ''}`.trimEnd(),
    `CPF: ${t1?.cpf || ''}`.trimEnd(),
    `E-MAIL: ${t1?.email || ''}`.trimEnd(),
    '',
    `Nome segunda testemunha: ${t2?.nome || ''}`.trimEnd(),
    `CPF: ${t2?.cpf || ''}`.trimEnd(),
    `E-MAIL: ${t2?.email || ''}`.trimEnd(),
    '',
    'COPIAS DOS DOCUMENTOS:',
    '. RG/CPF ou CNH',
    '. COMP. DE END. ATUALIZADO',
    '',
    '-> COMPROVANTE DE ESTADO CIVIL:',
    '. CERTIDÃO DE NASCIMENTO - se solteiro',
    '. CERTIDÃO DE CASAMENTO - se casado',
    '. CERTIDÃO DE CASAMENTO COM AVERBAÇÃO DE DIVORCIO - se divorciado',
    '. CERTIDÃO DE CASAMENTO E AVERBAÇÃO DE ÓBITO - se viúvo',
    '',
    '-> COMPROVAÇÕES DE RENDA:',
    '. HOLERITE ATUAL - (3 últimos)',
    '. CARTEIRA DE TRABALHO - pagina foto, identificação, e todos os contratos de trabalho, PIS.',
    '. EXTRATO DO FGTS - se for utilizar',
    '. DECLARAÇÃO DO IMPOSTO DE RENDA - IRPF recibo de entrega e todas as páginas enviadas a Receita.',
    '',
    'Obs: No Caso de renda informal, apresentar os 6 últimos extratos de conta corrente.',
    '',
    'CERTIFIQUE-SE DE TER PREENCHIDO TODOS OS CAMPOS POR GENTILEZA'
  ].join('\n');
}

export function abrirWhatsAppComMensagem(telefone: string | undefined, mensagem: string): boolean {
  const digits = (telefone || '').replace(/\D/g, '');
  if (digits.length < 10) return false;
  const fone = digits.startsWith('55') ? digits : `55${digits}`;
  const url = `https://wa.me/${fone}?text=${encodeURIComponent(mensagem)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export interface ResultadoParseWhatsApp {
  titular: {
    nome?: string;
    profissao?: string;
    estadoCivil?: string;
    rendaEstimada?: number;
    cpf?: string;
    rg?: string;
    enderecoCorrespondencia?: string;
    bairro?: string;
    cidade?: string;
    cep?: string;
    telefone?: string;
    email?: string;
    formaRecebimento?: FormaRecebimento;
    dadosBancariosPix?: string;
    cnpj?: string;
    razaoSocial?: string;
    ie?: string;
    im?: string;
    site?: string;
    imovelGarantiaEndereco?: string;
    matriculaImovelGarantia?: string;
  };
  conjuge?: {
    nome?: string;
    profissao?: string;
    rendaEstimada?: number;
    cpf?: string;
    rg?: string;
    endereco?: string;
    bairro?: string;
    cidade?: string;
    cep?: string;
    telefone?: string;
    email?: string;
  };
  camposPreenchidos: number;
}

function normalizarChave(chaveRaw: string): string {
  return chaveRaw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export function parsearRespostaWhatsApp(texto: string): ResultadoParseWhatsApp {
  const linhas = texto.split(/\r?\n/);
  const titular: ResultadoParseWhatsApp['titular'] = {};
  const conjuge: NonNullable<ResultadoParseWhatsApp['conjuge']> = {};
  let emConjuge = false;
  let camposPreenchidos = 0;

  for (const linhaRaw of linhas) {
    const linha = linhaRaw.trim();
    if (!linha) continue;

    const normLinha = normalizarChave(linha);
    if (normLinha.includes('DADOS CONJUGE') || normLinha.includes('DADOS DO CONJUGE')) {
      emConjuge = true;
      continue;
    }

    if (/\(X\)\s*PIX/i.test(linha)) {
      titular.formaRecebimento = 'pix';
      camposPreenchidos++;
      continue;
    }
    if (/\(X\)\s*DINHEIRO/i.test(linha)) {
      titular.formaRecebimento = 'dinheiro';
      camposPreenchidos++;
      continue;
    }
    if (/\(X\)\s*TED/i.test(linha)) {
      titular.formaRecebimento = 'ted';
      camposPreenchidos++;
      continue;
    }

    const idxDoisPontos = linha.indexOf(':');
    if (idxDoisPontos <= 0) continue;

    const chave = normalizarChave(linha.slice(0, idxDoisPontos));
    const valor = linha.slice(idxDoisPontos + 1).trim();
    if (!valor) continue;

    const destino = emConjuge ? conjuge : titular;

    if (chave.includes('RAZAO SOCIAL')) {
      titular.razaoSocial = valor;
      camposPreenchidos++;
    } else if (chave === 'CNPJ') {
      titular.cnpj = maskCnpj(valor);
      camposPreenchidos++;
    } else if (chave === 'IE' || chave.includes('INSCRICAO ESTADUAL')) {
      titular.ie = valor;
      camposPreenchidos++;
    } else if (chave === 'IM' || chave.includes('INSCRICAO MUNICIPAL')) {
      titular.im = valor;
      camposPreenchidos++;
    } else if (chave === 'SITE') {
      titular.site = valor;
      camposPreenchidos++;
    } else if (chave.includes('PIX')) {
      titular.formaRecebimento = 'pix';
      titular.dadosBancariosPix = valor;
      camposPreenchidos++;
    } else if (chave.includes('NOME')) {
      destino.nome = valor;
      camposPreenchidos++;
    } else if (chave.includes('PROFISS')) {
      destino.profissao = valor;
      camposPreenchidos++;
    } else if (chave.includes('ESTADO CIVIL') && !emConjuge) {
      titular.estadoCivil = valor;
      camposPreenchidos++;
    } else if (chave.includes('RENDA')) {
      const num = parseFloat(valor.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
      if (!isNaN(num)) {
        destino.rendaEstimada = num;
        camposPreenchidos++;
      }
    } else if (chave === 'CPF') {
      destino.cpf = maskCpf(valor);
      camposPreenchidos++;
    } else if (chave === 'RG') {
      destino.rg = maskRg(valor);
      camposPreenchidos++;
    } else if (chave.includes('ENDERECO DO IMOVEL DADO COMO GARANTIA')) {
      titular.imovelGarantiaEndereco = valor;
      camposPreenchidos++;
    } else if (chave.includes('MATRICULA ATUALIZADA DO IMOVEL') || chave === 'MATRICULA') {
      titular.matriculaImovelGarantia = valor;
      camposPreenchidos++;
    } else if (chave.startsWith('END')) {
      if (emConjuge) {
        conjuge.endereco = valor;
      } else {
        titular.enderecoCorrespondencia = valor;
      }
      camposPreenchidos++;
    } else if (chave === 'BAIRRO') {
      destino.bairro = valor;
      camposPreenchidos++;
    } else if (chave === 'CIDADE') {
      destino.cidade = valor;
      camposPreenchidos++;
    } else if (chave === 'CEP') {
      destino.cep = maskCep(valor);
      camposPreenchidos++;
    } else if (chave.includes('TELEFONE') || chave.includes('WHATS') || chave.includes('CELULAR')) {
      destino.telefone = maskTelefone(valor);
      camposPreenchidos++;
    } else if (chave.includes('E-MAIL') || chave === 'EMAIL') {
      destino.email = valor.toLowerCase();
      camposPreenchidos++;
    }
  }

  return {
    titular,
    conjuge: Object.keys(conjuge).length > 0 ? conjuge : undefined,
    camposPreenchidos
  };
}
