import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileImage,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
  X
} from 'lucide-react';
import { AnexoArquivo, PastaDigital } from '../../types';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  corresponderTextoArquivo,
  descreverCaminhoPasta,
  ROOT_FOLDER_ID
} from '../../utils/buscaArquivos';
import { useToast } from '../Toast';

export interface PastaDigitalContainer {
  id: string;
  numeroOrdem: string;
  pastasDigitais?: PastaDigital[];
  anexos: AnexoArquivo[];
}

interface SessaoPastaDigitalProps<T extends PastaDigitalContainer> {
  contrato: T;
  onChangeContrato: (atualizado: T) => void;
  rootLabel?: string;
  breadcrumbPrefix?: Array<{ label: string; onClick?: () => void }>;
  onVoltarAcimaDaRaiz?: () => void;
  initialFolderId?: string | null;
}

const MAX_EMBED_BYTES = 3 * 1024 * 1024; // 3 MB (fallback offline)
const MAX_STORAGE_BYTES = 20 * 1024 * 1024; // 20 MB (Supabase Storage)
const STORAGE_BUCKET = 'pastas-contratos';

function sanitizarNomeArquivoStorage(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'arquivo';
}

function formatarTamanhoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

async function lerArquivoParaAnexo(
  file: File,
  pastaId: string,
  contratoId: string
): Promise<{ anexo: AnexoArquivo; ignoradoPorSerDiretorio?: boolean }> {
  // Em alguns navegadores uma pasta arrastada aparece em FileList com tamanho 0 e sem MIME/extensão
  if (file.size === 0 && !file.type && !file.name.includes('.')) {
    return {
      anexo: {
        id: '',
        nome: file.name,
        categoria: 'geral',
        pastaId,
        tamanho: '0 B',
        dataUpload: ''
      },
      ignoradoPorSerDiretorio: true
    };
  }

  const anexoId = `anx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const base: AnexoArquivo = {
    id: anexoId,
    nome: file.name,
    categoria: 'geral',
    pastaId,
    tipoMime: file.type || undefined,
    tamanho: formatarTamanhoArquivo(file.size),
    dataUpload: new Date().toLocaleDateString('pt-BR')
  };

  if (file.size > MAX_STORAGE_BYTES) {
    return {
      anexo: {
        ...base,
        erroUpload: `Arquivo acima do limite de 20 MB (${formatarTamanhoArquivo(file.size)})`
      } as AnexoArquivo & { erroUpload?: string }
    };
  }

  if (isSupabaseConfigured && supabase && file.size > 0 && file.size <= MAX_STORAGE_BYTES) {
    const nomeSeguro = sanitizarNomeArquivoStorage(file.name);
    const caminho = `${contratoId}/${anexoId}_${nomeSeguro}`;
    for (let tentativa = 1; tentativa <= 2; tentativa++) {
      try {
        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(caminho, file, {
            contentType: file.type || 'application/octet-stream',
            upsert: true
          });

        if (!uploadError) {
          const { data: pubData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(caminho);
          return {
            anexo: {
              ...base,
              storagePath: caminho,
              url: pubData.publicUrl
            }
          };
        }
        console.warn(`Tentativa ${tentativa} falhou no Supabase Storage:`, uploadError.message);
      } catch (err) {
        console.warn(`Erro na tentativa ${tentativa} para Supabase Storage:`, err);
      }
    }
  }

  if (file.size <= MAX_EMBED_BYTES) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          anexo: {
            ...base,
            url: typeof reader.result === 'string' ? reader.result : undefined
          }
        });
      };
      reader.onerror = () => resolve({ anexo: base });
      reader.readAsDataURL(file);
    });
  }

  return { anexo: base };
}

function lerTodasEntradasDiretorio(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve) => {
    const acumulado: FileSystemEntry[] = [];
    const lerLote = () => {
      reader.readEntries(
        (lote) => {
          if (lote.length === 0) {
            resolve(acumulado);
          } else {
            acumulado.push(...lote);
            lerLote();
          }
        },
        () => resolve(acumulado)
      );
    };
    lerLote();
  });
}

function lerArquivoDeEntry(entry: FileSystemFileEntry): Promise<File | null> {
  return new Promise((resolve) => {
    entry.file(
      (file) => resolve(file),
      () => resolve(null)
    );
  });
}

function coletarSubarvoreIds(pastaId: string, pastas: PastaDigital[]): Set<string> {
  const ids = new Set<string>([pastaId]);
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const p of pastas) {
      if (p.parentId && ids.has(p.parentId) && !ids.has(p.id)) {
        ids.add(p.id);
        mudou = true;
      }
    }
  }
  return ids;
}

export function SessaoPastaDigital<T extends PastaDigitalContainer>({
  contrato,
  onChangeContrato,
  rootLabel = 'Arquivo',
  breadcrumbPrefix = [],
  onVoltarAcimaDaRaiz,
  initialFolderId
}: SessaoPastaDigitalProps<T>) {
  const { showToast } = useToast();
  const contratoRef = useRef(contrato);
  contratoRef.current = contrato;
  const onChangeRef = useRef(onChangeContrato);
  onChangeRef.current = onChangeContrato;
  const pastas = useMemo(() => contrato.pastasDigitais || [], [contrato.pastasDigitais]);
  const pastaIdsExistentes = useMemo(() => new Set(pastas.map((p) => p.id)), [pastas]);

  const [pastaAtualId, setPastaAtualId] = useState<string>(initialFolderId || ROOT_FOLDER_ID);
  const [expandidas, setExpandidas] = useState<Record<string, boolean>>({ [ROOT_FOLDER_ID]: true });
  const [buscaInterna, setBuscaInterna] = useState('');

  useEffect(() => {
    if (initialFolderId) {
      setPastaAtualId(initialFolderId);
      setExpandidas((prev) => ({ ...prev, [ROOT_FOLDER_ID]: true, [initialFolderId]: true }));
    }
  }, [initialFolderId]);

  // Mantém diretórios da árvore expandidos automaticamente para que arquivos/pastas não fiquem escondidos
  useEffect(() => {
    if (pastas.length === 0) return;
    setExpandidas((prev) => {
      const next = { ...prev, [ROOT_FOLDER_ID]: true };
      let mudou = !prev[ROOT_FOLDER_ID];
      for (const p of pastas) {
        if (next[p.id] === undefined) {
          next[p.id] = true;
          mudou = true;
        }
      }
      return mudou ? next : prev;
    });
  }, [pastas]);
  const [criandoPasta, setCriandoPasta] = useState(false);
  const [nomeNovaPasta, setNomeNovaPasta] = useState('');
  const [renomeandoId, setRenomeandoId] = useState<string | null>(null);
  const [nomeRenomear, setNomeRenomear] = useState('');
  const [confirmarExcluirPastaId, setConfirmarExcluirPastaId] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [previewAnexo, setPreviewAnexo] = useState<AnexoArquivo | null>(null);
  const [progressoUpload, setProgressoUpload] = useState<{
    ativo: boolean;
    enviados: number;
    total: number;
    etiqueta: string;
  }>({ ativo: false, enviados: 0, total: 0, etiqueta: '' });
  const [conflitoImportacao, setConflitoImportacao] = useState<{
    itensTodos: Array<{ file: File; pastaId: string }>;
    itensNovos: Array<{ file: File; pastaId: string }>;
    duplicadosNomes: string[];
    pastasAtualizadas: PastaDigital[];
    pastasCriadasIds: string[];
    primeiraPastaAbrir?: string | null;
    etiquetaBase: string;
  } | null>(null);

  const pastaAtualExiste = pastaAtualId === ROOT_FOLDER_ID || pastaIdsExistentes.has(pastaAtualId);
  const diretorioAtivoId = pastaAtualExiste ? pastaAtualId : ROOT_FOLDER_ID;

  const resolverPastaArquivo = (anx: AnexoArquivo): string => {
    if (!anx.pastaId || anx.pastaId === ROOT_FOLDER_ID) return ROOT_FOLDER_ID;
    return pastaIdsExistentes.has(anx.pastaId) ? anx.pastaId : ROOT_FOLDER_ID;
  };

  // Trilha (breadcrumb) até o diretório ativo
  const breadcrumb = useMemo(() => {
    const caminho: Array<{ id: string; nome: string }> = [];
    let cursor: string | null = diretorioAtivoId;
    const visitados = new Set<string>();
    while (cursor && cursor !== ROOT_FOLDER_ID && !visitados.has(cursor)) {
      visitados.add(cursor);
      const found = pastas.find((p) => p.id === cursor);
      if (!found) break;
      caminho.unshift({ id: found.id, nome: found.nome });
      cursor = found.parentId || ROOT_FOLDER_ID;
    }
    return [{ id: ROOT_FOLDER_ID, nome: rootLabel }, ...caminho];
  }, [diretorioAtivoId, pastas, rootLabel]);

  const subpastasDoDiretorio = useMemo(
    () =>
      pastas
        .filter((p) => (p.parentId || ROOT_FOLDER_ID) === diretorioAtivoId)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [diretorioAtivoId, pastas]
  );

  const arquivosDoDiretorio = useMemo(
    () => contrato.anexos.filter((anx) => resolverPastaArquivo(anx) === diretorioAtivoId),
    [contrato.anexos, diretorioAtivoId, pastaIdsExistentes]
  );

  const termoBuscaAtivo = buscaInterna.trim().length > 0;

  const arquivosEncontradosBusca = useMemo(() => {
    if (!termoBuscaAtivo) return [];
    return contrato.anexos.filter((anx) => corresponderTextoArquivo(anx.nome, buscaInterna));
  }, [termoBuscaAtivo, contrato.anexos, buscaInterna]);

  const subpastasEncontradasBusca = useMemo(() => {
    if (!termoBuscaAtivo) return [];
    return pastas.filter((p) => corresponderTextoArquivo(p.nome, buscaInterna));
  }, [termoBuscaAtivo, pastas, buscaInterna]);

  const contarItensNaPasta = (id: string) => {
    const subIds = id === ROOT_FOLDER_ID ? null : coletarSubarvoreIds(id, pastas);
    if (!subIds) return contrato.anexos.length;
    return contrato.anexos.filter((a) => subIds.has(resolverPastaArquivo(a))).length;
  };

  const abrirDiretorio = (id: string) => {
    setPastaAtualId(id);
    setExpandidas((prev) => ({ ...prev, [id]: true }));
    setConfirmarExcluirPastaId(null);
  };

  const voltarUmNivel = () => {
    if (breadcrumb.length <= 1) return;
    abrirDiretorio(breadcrumb[breadcrumb.length - 2].id);
  };

  const handleCriarPasta = (e?: React.FormEvent) => {
    e?.preventDefault();
    const nome = nomeNovaPasta.trim();
    if (!nome) {
      showToast('Informe um nome para a pasta.', 'error');
      return;
    }
    const duplicada = pastas.some(
      (p) =>
        (p.parentId || ROOT_FOLDER_ID) === diretorioAtivoId &&
        p.nome.toLowerCase() === nome.toLowerCase()
    );
    if (duplicada) {
      showToast(`Já existe uma pasta "${nome}" neste diretório.`, 'error');
      return;
    }

    const nova: PastaDigital = {
      id: `dir_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      nome,
      parentId: diretorioAtivoId,
      criadaEm: new Date().toLocaleDateString('pt-BR')
    };

    onChangeContrato({
      ...contrato,
      pastasDigitais: [...pastas, nova]
    });

    setExpandidas((prev) => ({ ...prev, [diretorioAtivoId]: true, [nova.id]: true }));
    setNomeNovaPasta('');
    setCriandoPasta(false);
    showToast(`Pasta "${nome}" criada em ${breadcrumb[breadcrumb.length - 1].nome}.`, 'success');
  };

  const handleSalvarRenomear = (id: string) => {
    const nome = nomeRenomear.trim();
    if (!nome) {
      showToast('O nome da pasta não pode ficar vazio.', 'error');
      return;
    }
    onChangeContrato({
      ...contrato,
      pastasDigitais: pastas.map((p) => (p.id === id ? { ...p, nome } : p))
    });
    setRenomeandoId(null);
    setNomeRenomear('');
    showToast(`Pasta renomeada para "${nome}".`, 'success');
  };

  const excluirPasta = (id: string, forcar = false) => {
    const subIds = coletarSubarvoreIds(id, pastas);
    const totalArquivosDentro = contrato.anexos.filter((a) => subIds.has(resolverPastaArquivo(a))).length;
    const temSubpastas = subIds.size > 1;

    if (!forcar && (totalArquivosDentro > 0 || temSubpastas)) {
      setConfirmarExcluirPastaId(id);
      return;
    }

    const alvo = pastas.find((p) => p.id === id);
    const novasPastas = pastas.filter((p) => !subIds.has(p.id));
    const novosAnexos = contrato.anexos.filter((a) => !subIds.has(resolverPastaArquivo(a)));

    onChangeContrato({
      ...contrato,
      pastasDigitais: novasPastas,
      anexos: novosAnexos
    });

    if (subIds.has(diretorioAtivoId)) {
      setPastaAtualId(alvo?.parentId || ROOT_FOLDER_ID);
    }
    setConfirmarExcluirPastaId(null);
    showToast(`Pasta "${alvo?.nome || 'Selecionada'}" removida.`, 'info');
  };

  const garantirPastaNaLista = (
    listaTrabalho: PastaDigital[],
    nomePasta: string,
    parentId: string
  ): { pasta: PastaDigital; criadaAgora: boolean } => {
    const existente = listaTrabalho.find(
      (p) =>
        (p.parentId || ROOT_FOLDER_ID) === parentId &&
        p.nome.toLowerCase() === nomePasta.toLowerCase()
    );
    if (existente) return { pasta: existente, criadaAgora: false };

    const nova: PastaDigital = {
      id: `dir_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      nome: nomePasta,
      parentId,
      criadaEm: new Date().toLocaleDateString('pt-BR')
    };
    listaTrabalho.push(nova);
    return { pasta: nova, criadaAgora: true };
  };

  const executarUploadLotes = async ({
    itens,
    pastasAtualizadas,
    pastasCriadasIds,
    primeiraPastaAbrir,
    etiquetaBase,
    sobrepor = false
  }: {
    itens: Array<{ file: File; pastaId: string }>;
    pastasAtualizadas: PastaDigital[];
    pastasCriadasIds: string[];
    primeiraPastaAbrir?: string | null;
    etiquetaBase: string;
    sobrepor?: boolean;
  }) => {
    const LOTE_UPLOAD = 5;

    if (pastasCriadasIds.length > 0) {
      setExpandidas((prev) => {
        const next = { ...prev, [diretorioAtivoId]: true };
        for (const id of pastasCriadasIds) next[id] = true;
        return next;
      });
      if (primeiraPastaAbrir) {
        setPastaAtualId(primeiraPastaAbrir);
      }
      if (itens.length > 0) {
        onChangeRef.current({
          ...contratoRef.current,
          pastasDigitais: pastasAtualizadas
        });
      }
    }

    let anexosBase = [...contratoRef.current.anexos];
    if (sobrepor && itens.length > 0) {
      const chavesNovas = new Set(
        itens.map((it) => `${it.pastaId}::${it.file.name.trim().toLowerCase()}`)
      );
      const removidos = anexosBase.filter((a) =>
        chavesNovas.has(`${resolverPastaArquivo(a)}::${a.nome.trim().toLowerCase()}`)
      );
      const storagePathsParaRemover = removidos
        .map((r) => r.storagePath)
        .filter((p): p is string => Boolean(p));
      if (storagePathsParaRemover.length > 0 && isSupabaseConfigured && supabase) {
        supabase.storage.from(STORAGE_BUCKET).remove(storagePathsParaRemover).catch(console.warn);
      }
      anexosBase = anexosBase.filter(
        (a) => !chavesNovas.has(`${resolverPastaArquivo(a)}::${a.nome.trim().toLowerCase()}`)
      );
    }

    let anexosAcumulados = anexosBase;
    let totalAnexadosAgora = 0;
    let totalAcimaLimite = 0;

    setProgressoUpload({
      ativo: true,
      enviados: 0,
      total: itens.length,
      etiqueta: etiquetaBase
    });

    try {
      for (let i = 0; i < itens.length; i += LOTE_UPLOAD) {
        const lote = itens.slice(i, i + LOTE_UPLOAD);
        const resultados = await Promise.all(
          lote.map((item) => lerArquivoParaAnexo(item.file, item.pastaId, contratoRef.current.id))
        );
        const validos = resultados
          .filter((r) => !r.ignoradoPorSerDiretorio)
          .map((r) => r.anexo as AnexoArquivo & { erroUpload?: string });

        const aceitos: AnexoArquivo[] = [];
        for (const item of validos) {
          if (item.erroUpload) {
            totalAcimaLimite++;
          } else {
            aceitos.push(item);
          }
        }

        if (aceitos.length > 0) {
          totalAnexadosAgora += aceitos.length;
          anexosAcumulados = [...aceitos, ...anexosAcumulados];
          onChangeRef.current({
            ...contratoRef.current,
            pastasDigitais: pastasAtualizadas,
            anexos: anexosAcumulados
          });
        }

        setProgressoUpload({
          ativo: true,
          enviados: Math.min(i + lote.length, itens.length),
          total: itens.length,
          etiqueta: etiquetaBase
        });
      }

      if (itens.length === 0 && pastasCriadasIds.length > 0) {
        onChangeRef.current({
          ...contratoRef.current,
          pastasDigitais: pastasAtualizadas
        });
      }

      if (totalAcimaLimite > 0) {
        showToast(
          `${totalAcimaLimite} ${totalAcimaLimite === 1 ? 'arquivo excedeu' : 'arquivos excederam'} o limite de 20 MB e não puderam ser enviados.`,
          'error'
        );
      }

      const pastaNome = breadcrumb[breadcrumb.length - 1].nome;
      if (totalAnexadosAgora > 0 || pastasCriadasIds.length > 0) {
        showToast(
          pastasCriadasIds.length > 0
            ? `${pastasCriadasIds.length} ${pastasCriadasIds.length === 1 ? 'pasta' : 'pastas'} e ${totalAnexadosAgora} ${totalAnexadosAgora === 1 ? 'arquivo importado' : 'arquivos importados'} em ${pastaNome}.`
            : totalAnexadosAgora === 1
              ? `1 documento anexado em ${pastaNome}.`
              : `${totalAnexadosAgora} documentos anexados em ${pastaNome}.`,
          'success'
        );
      } else {
        showToast(
          'Nenhum arquivo válido encontrado. Para enviar pastas inteiras, use "Importar Pasta" ou arraste a pasta.',
          'info'
        );
      }
    } finally {
      setProgressoUpload({ ativo: false, enviados: 0, total: 0, etiqueta: '' });
    }
  };

  const enviarEmLotes = async ({
    itens,
    pastasAtualizadas,
    pastasCriadasIds,
    primeiraPastaAbrir,
    etiquetaBase
  }: {
    itens: Array<{ file: File; pastaId: string }>;
    pastasAtualizadas: PastaDigital[];
    pastasCriadasIds: string[];
    primeiraPastaAbrir?: string | null;
    etiquetaBase: string;
  }) => {
    const existentesChaves = new Set(
      contratoRef.current.anexos.map(
        (a) => `${resolverPastaArquivo(a)}::${a.nome.trim().toLowerCase()}`
      )
    );

    const itensNovos: Array<{ file: File; pastaId: string }> = [];
    const duplicadosNomes: string[] = [];

    for (const item of itens) {
      const chave = `${item.pastaId}::${item.file.name.trim().toLowerCase()}`;
      if (existentesChaves.has(chave)) {
        duplicadosNomes.push(item.file.name);
      } else {
        itensNovos.push(item);
      }
    }

    if (duplicadosNomes.length > 0) {
      setConflitoImportacao({
        itensTodos: itens,
        itensNovos,
        duplicadosNomes,
        pastasAtualizadas,
        pastasCriadasIds,
        primeiraPastaAbrir,
        etiquetaBase
      });
      return;
    }

    await executarUploadLotes({
      itens,
      pastasAtualizadas,
      pastasCriadasIds,
      primeiraPastaAbrir,
      etiquetaBase
    });
  };

  const processarArquivos = async (fileList: FileList | File[]) => {
    const arquivos = Array.from(fileList);
    if (arquivos.length === 0) return;

    const pastasTrabalho = [...pastas];
    const pastasCriadasIds: string[] = [];
    const itensParaEnviar: Array<{ file: File; pastaId: string }> = [];
    let primeiraPastaCriadaId: string | null = null;

    for (const file of arquivos) {
      let pastaDestino = diretorioAtivoId;
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;

      if (rel && rel.includes('/')) {
        const partes = rel.split('/').filter(Boolean);
        partes.pop(); // remove nome do arquivo
        let cursor = diretorioAtivoId;
        for (const nomeDir of partes) {
          const { pasta, criadaAgora } = garantirPastaNaLista(pastasTrabalho, nomeDir, cursor);
          if (criadaAgora) {
            pastasCriadasIds.push(pasta.id);
            if (!primeiraPastaCriadaId) primeiraPastaCriadaId = pasta.id;
          }
          cursor = pasta.id;
        }
        pastaDestino = cursor;
      }

      if (file.size > 0 || file.type !== '' || file.name.includes('.')) {
        itensParaEnviar.push({ file, pastaId: pastaDestino });
      }
    }

    if (itensParaEnviar.length === 0 && pastasCriadasIds.length === 0) {
      showToast('Nenhum arquivo válido encontrado. Para enviar pastas inteiras, use "Importar Pasta" ou arraste a pasta.', 'info');
      return;
    }

    await enviarEmLotes({
      itens: itensParaEnviar,
      pastasAtualizadas: pastasTrabalho,
      pastasCriadasIds,
      primeiraPastaAbrir: primeiraPastaCriadaId,
      etiquetaBase: pastasCriadasIds.length > 0 ? 'Importando pasta para o servidor' : 'Enviando documentos'
    });
  };

  const processarDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setArrastando(false);

    // Captura síncrona antes de qualquer await (DataTransferItemList expira após o evento)
    const items = e.dataTransfer?.items ? Array.from(e.dataTransfer.items) : [];
    const entries = items
      .map((item) => item.webkitGetAsEntry?.())
      .filter((entry): entry is FileSystemEntry => Boolean(entry));

    if (entries.length === 0) {
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        await processarArquivos(e.dataTransfer.files);
      }
      return;
    }

    const pastasTrabalho = [...pastas];
    const pastasImportadasIds: string[] = [];
    const itensParaEnviar: Array<{ file: File; pastaId: string }> = [];
    let primeiroDiretorioRaizDrop: string | null = null;

    setProgressoUpload({
      ativo: true,
      enviados: 0,
      total: 0,
      etiqueta: 'Lendo estrutura da pasta arrastada...'
    });

    const percorrerEntry = async (entry: FileSystemEntry, parentId: string, ehRaizDrop: boolean) => {
      if (entry.isFile) {
        const file = await lerArquivoDeEntry(entry as FileSystemFileEntry);
        if (file && (file.size > 0 || file.type !== '' || file.name.includes('.'))) {
          itensParaEnviar.push({ file, pastaId: parentId });
        }
        return;
      }

      if (entry.isDirectory) {
        const dirEntry = entry as FileSystemDirectoryEntry;
        const { pasta } = garantirPastaNaLista(pastasTrabalho, dirEntry.name, parentId);
        pastasImportadasIds.push(pasta.id);
        if (ehRaizDrop && !primeiroDiretorioRaizDrop) {
          primeiroDiretorioRaizDrop = pasta.id;
        }
        const reader = dirEntry.createReader();
        const filhos = await lerTodasEntradasDiretorio(reader);
        for (const filho of filhos) {
          await percorrerEntry(filho, pasta.id, false);
        }
      }
    };

    try {
      for (const entry of entries) {
        await percorrerEntry(entry, diretorioAtivoId, true);
      }
    } catch (err) {
      console.error('[PastaDigital] Erro ao ler pasta arrastada:', err);
      setProgressoUpload({ ativo: false, enviados: 0, total: 0, etiqueta: '' });
      showToast('Não foi possível ler os arquivos da pasta arrastada.', 'error');
      return;
    }

    if (pastasImportadasIds.length === 0 && itensParaEnviar.length === 0) {
      setProgressoUpload({ ativo: false, enviados: 0, total: 0, etiqueta: '' });
      showToast('Nenhum arquivo encontrado nos itens arrastados.', 'info');
      return;
    }

    await enviarEmLotes({
      itens: itensParaEnviar,
      pastasAtualizadas: pastasTrabalho,
      pastasCriadasIds: pastasImportadasIds,
      primeiraPastaAbrir: primeiroDiretorioRaizDrop,
      etiquetaBase: pastasImportadasIds.length > 0 ? 'Importando pasta para o servidor' : 'Enviando documentos'
    });
  };

  const handleMoverArquivo = (anexoId: string, destinoPastaId: string) => {
    onChangeContrato({
      ...contrato,
      anexos: contrato.anexos.map((a) => (a.id === anexoId ? { ...a, pastaId: destinoPastaId } : a))
    });
    const destinoNome =
      destinoPastaId === ROOT_FOLDER_ID
        ? 'Arquivo'
        : pastas.find((p) => p.id === destinoPastaId)?.nome || 'Arquivo';
    showToast(`Documento movido para "${destinoNome}".`, 'info');
  };

  const handleRemoverArquivo = (anexoId: string) => {
    const alvo = contrato.anexos.find((a) => a.id === anexoId);
    if (alvo?.storagePath && isSupabaseConfigured && supabase) {
      supabase.storage.from(STORAGE_BUCKET).remove([alvo.storagePath]).catch(console.warn);
    }
    onChangeContrato({
      ...contrato,
      anexos: contrato.anexos.filter((a) => a.id !== anexoId)
    });
    if (previewAnexo?.id === anexoId) setPreviewAnexo(null);
    showToast(`Arquivo "${alvo?.nome || ''}" removido.`, 'info');
  };

  const renderArvore = (parentId: string, nivel: number): React.ReactNode => {
    const filhas = pastas
      .filter((p) => (p.parentId || ROOT_FOLDER_ID) === parentId)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    return filhas.map((p) => {
      const temFilhas = pastas.some((sub) => (sub.parentId || ROOT_FOLDER_ID) === p.id);
      const aberta = Boolean(expandidas[p.id]);
      const selecionada = diretorioAtivoId === p.id;
      const qtd = contarItensNaPasta(p.id);

      return (
        <div key={p.id}>
          <div
            style={{ paddingLeft: `${nivel * 14 + 8}px` }}
            className={`group flex items-center justify-between gap-1 py-1.5 pr-2 rounded-lg text-xs cursor-pointer transition-colors ${
              selecionada
                ? 'bg-rose-50 text-[#B91C1C] dark:bg-rose-950/50 dark:text-rose-300 font-semibold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
            onClick={() => abrirDiretorio(p.id)}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {temFilhas ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandidas((prev) => ({ ...prev, [p.id]: !aberta }));
                  }}
                  aria-label={aberta ? `Recolher ${p.nome}` : `Expandir ${p.nome}`}
                  className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  {aberta ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              ) : (
                <span className="w-4 inline-block shrink-0" />
              )}
              {selecionada ? (
                <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span className="truncate">{p.nome}</span>
            </div>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {qtd}
            </span>
          </div>
          {aberta && temFilhas && renderArvore(p.id, nivel + 1)}
        </div>
      );
    });
  };

  return (
    <div
      className={`space-y-4 rounded-xl transition-colors ${
        arrastando ? 'ring-2 ring-[#B91C1C]/40 bg-rose-50/20 dark:bg-rose-950/10 p-1 -m-1' : ''
      }`}
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setArrastando(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        if (!arrastando) setArrastando(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setArrastando(false);
        }
      }}
      onDrop={processarDrop}
      onPaste={(e) => {
        if (e.clipboardData?.files && e.clipboardData.files.length > 0) {
          e.preventDefault();
          processarArquivos(e.clipboardData.files);
        }
      }}
    >
      {/* Cabeçalho e barra de ações */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>{rootLabel} · {contrato.anexos.length} {contrato.anexos.length === 1 ? 'arquivo' : 'arquivos'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize diretórios livremente dentro de <strong>{rootLabel}</strong> (duplo-clique para abrir pastas) e anexe documentos aqui.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar arquivo por nome..."
              value={buscaInterna}
              onChange={(e) => setBuscaInterna(e.target.value)}
              className="w-full text-xs pl-8 pr-7 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-[#B91C1C]"
            />
            {buscaInterna && (
              <button
                type="button"
                onClick={() => setBuscaInterna('')}
                aria-label="Limpar busca de arquivo"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setCriandoPasta((v) => !v);
              setNomeNovaPasta('');
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-amber-500" />
            <span>Nova Pasta</span>
          </button>

          <label className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            <FolderOpen className="w-4 h-4 text-amber-500" />
            <span>Importar Pasta</span>
            <input
              type="file"
              multiple
              {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
              onChange={(e) => {
                if (e.target.files) processarArquivos(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>

          <label className="px-3 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
            <UploadCloud className="w-4 h-4" />
            <span>Anexar documento</span>
            <input
              type="file"
              multiple
              onChange={(e) => {
                if (e.target.files) processarArquivos(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Barra de progresso de upload em lote */}
      {progressoUpload.ativo && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5 animate-fade-in">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <span>{progressoUpload.etiqueta}</span>
            <span className="tabular-nums">
              {progressoUpload.total > 0
                ? `Enviando ${progressoUpload.enviados} de ${progressoUpload.total} ${progressoUpload.total === 1 ? 'arquivo' : 'arquivos'}...`
                : 'Preparando arquivos...'}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-amber-200/70 dark:bg-amber-900/50 overflow-hidden">
            <div
              className="h-full bg-[#B91C1C] transition-all duration-200"
              style={{
                width:
                  progressoUpload.total > 0
                    ? `${Math.max(8, Math.round((progressoUpload.enviados / progressoUpload.total) * 100))}%`
                    : '25%'
              }}
            />
          </div>
        </div>
      )}

      {/* Formulário inline de Nova Pasta */}
      {criandoPasta && (
        <form
          onSubmit={handleCriarPasta}
          className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center gap-2 animate-fade-in"
        >
          <FolderPlus className="w-4 h-4 text-amber-500 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder={`Nome da nova pasta dentro de "${breadcrumb[breadcrumb.length - 1].nome}"...`}
            value={nomeNovaPasta}
            onChange={(e) => setNomeNovaPasta(e.target.value)}
            className="flex-1 min-w-[200px] text-xs px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-[#B91C1C]"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
          >
            Criar pasta
          </button>
          <button
            type="button"
            onClick={() => setCriandoPasta(false)}
            className="px-3 py-2 rounded-lg text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
        </form>
      )}

      {/* Corpo estilo Explorador de Arquivos */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Coluna Esquerda: Árvore de Diretórios */}
        <div className="md:col-span-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1 max-h-[420px] overflow-y-auto">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 px-2 pb-1">
            Diretórios
          </div>

          <div
            onClick={() => abrirDiretorio(ROOT_FOLDER_ID)}
            className={`flex items-center justify-between gap-1.5 py-1.5 px-2 rounded-lg text-xs cursor-pointer transition-colors ${
              diretorioAtivoId === ROOT_FOLDER_ID
                ? 'bg-rose-50 text-[#B91C1C] dark:bg-rose-950/50 dark:text-rose-300 font-bold'
                : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-semibold'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {diretorioAtivoId === ROOT_FOLDER_ID ? (
                <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span className="truncate">{rootLabel}</span>
            </div>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 tabular-nums">
              {contrato.anexos.length}
            </span>
          </div>

          {renderArvore(ROOT_FOLDER_ID, 1)}
        </div>

        {/* Coluna Direita: Conteúdo da Pasta Atual */}
        <div
          className={`md:col-span-8 bg-slate-50 dark:bg-slate-950 border rounded-xl p-4 space-y-3 min-h-[300px] transition-colors ${
            arrastando
              ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/30 bg-rose-50/40 dark:bg-rose-950/20'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          {/* Breadcrumb + Botão Voltar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {(breadcrumb.length > 1 || onVoltarAcimaDaRaiz) && (
                <button
                  type="button"
                  onClick={() => {
                    if (breadcrumb.length > 1) {
                      voltarUmNivel();
                    } else if (onVoltarAcimaDaRaiz) {
                      onVoltarAcimaDaRaiz();
                    }
                  }}
                  className="mr-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar</span>
                </button>
              )}

              {breadcrumbPrefix.map((pref, pIdx) => (
                <React.Fragment key={`pref_${pIdx}_${pref.label}`}>
                  {pref.onClick ? (
                    <button
                      type="button"
                      onClick={pref.onClick}
                      className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer text-slate-500 dark:text-slate-400"
                    >
                      {pref.label}
                    </button>
                  ) : (
                    <span className="px-1.5 py-0.5 text-slate-500 dark:text-slate-400">{pref.label}</span>
                  )}
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </React.Fragment>
              ))}

              {breadcrumb.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                  <button
                    type="button"
                    onClick={() => abrirDiretorio(item.id)}
                    className={`px-1.5 py-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer ${
                      idx === breadcrumb.length - 1
                        ? 'font-bold text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.nome}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {subpastasDoDiretorio.length} {subpastasDoDiretorio.length === 1 ? 'pasta' : 'pastas'} · {arquivosDoDiretorio.length} {arquivosDoDiretorio.length === 1 ? 'arquivo' : 'arquivos'}
            </span>
          </div>

          {/* Confirmação inline de exclusão de pasta não vazia */}
          {confirmarExcluirPastaId && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#B91C1C] dark:text-red-300 font-semibold">
                Esta pasta possui subpastas ou documentos. Excluir tudo dentro dela?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmarExcluirPastaId(null)}
                  className="px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => excluirPasta(confirmarExcluirPastaId, true)}
                  className="px-2.5 py-1 rounded bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold cursor-pointer"
                >
                  Confirmar exclusão
                </button>
              </div>
            </div>
          )}

          {/* Resultados da busca por nome dentro do contrato */}
          {termoBuscaAtivo ? (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {arquivosEncontradosBusca.length} {arquivosEncontradosBusca.length === 1 ? 'arquivo' : 'arquivos'} e {subpastasEncontradasBusca.length} {subpastasEncontradasBusca.length === 1 ? 'pasta' : 'pastas'} para "{buscaInterna}"
              </div>

              {subpastasEncontradasBusca.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {subpastasEncontradasBusca.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        abrirDiretorio(p.id);
                        setBuscaInterna('');
                      }}
                      className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2.5 text-left hover:border-amber-400 cursor-pointer"
                    >
                      <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">{p.nome}</span>
                        <span className="text-[10px] text-slate-500 truncate block">
                          {descreverCaminhoPasta(p.id, pastas, rootLabel).join(' > ')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {arquivosEncontradosBusca.length > 0 ? (
                <div className="space-y-2">
                  {arquivosEncontradosBusca.map((anx) => {
                    const pastaAlvoId = resolverPastaArquivo(anx);
                    const caminho = descreverCaminhoPasta(pastaAlvoId, pastas, rootLabel).join(' > ');
                    const ehImagem = Boolean(anx.tipoMime?.startsWith('image/'));
                    return (
                      <div
                        key={anx.id}
                        className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                            {ehImagem ? <FileImage className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">
                              {anx.nome}
                            </span>
                            <span className="text-[10px] text-slate-500 truncate block">
                              {caminho} • {anx.tamanho}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              abrirDiretorio(pastaAlvoId);
                              setBuscaInterna('');
                            }}
                            className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-[#B91C1C] hover:text-white text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            Abrir pasta
                          </button>
                          {anx.url && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewAnexo(anx)}
                                title="Visualizar arquivo"
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={anx.url}
                                download={anx.nome}
                                title="Baixar arquivo"
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                subpastasEncontradasBusca.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">
                    Nenhum arquivo ou pasta encontrado com "{buscaInterna}".
                  </p>
                )
              )}
            </div>
          ) : (
            <>
              {/* Lista de Subpastas do diretório atual */}
          {subpastasDoDiretorio.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {subpastasDoDiretorio.map((p) => {
                const emRenomeacao = renomeandoId === p.id;
                const qtd = contarItensNaPasta(p.id);
                return (
                  <div
                    key={p.id}
                    className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-2 hover:border-amber-400/70 transition-colors"
                  >
                    {emRenomeacao ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          autoFocus
                          value={nomeRenomear}
                          onChange={(e) => setNomeRenomear(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSalvarRenomear(p.id);
                            if (e.key === 'Escape') setRenomeandoId(null);
                          }}
                          className="flex-1 text-xs p-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() => handleSalvarRenomear(p.id)}
                          className="px-2 py-1 text-[11px] bg-emerald-700 text-white rounded cursor-pointer"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => abrirDiretorio(p.id)}
                        onDoubleClick={() => abrirDiretorio(p.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <Folder className="w-5 h-5 text-amber-500 shrink-0" />
                        <div className="truncate">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">
                            {p.nome}
                          </span>
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {qtd} {qtd === 1 ? 'item' : 'itens'}
                          </span>
                        </div>
                      </button>
                    )}

                    {!emRenomeacao && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRenomeandoId(p.id);
                            setNomeRenomear(p.nome);
                          }}
                          title="Renomear pasta"
                          aria-label={`Renomear pasta ${p.nome}`}
                          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => excluirPasta(p.id)}
                          title="Excluir pasta"
                          aria-label={`Excluir pasta ${p.nome}`}
                          className="p-1.5 text-slate-400 hover:text-[#B91C1C] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Lista de Documentos do diretório atual */}
          {arquivosDoDiretorio.length > 0 ? (
            <div className="space-y-2">
              {arquivosDoDiretorio.map((anx) => {
                const ehImagem = Boolean(anx.tipoMime?.startsWith('image/'));
                return (
                  <div
                    key={anx.id}
                    className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {ehImagem && anx.url ? (
                        <img
                          src={anx.url}
                          alt={anx.nome}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                          {ehImagem ? <FileImage className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">
                          {anx.nome}
                        </span>
                        <span className="text-[10px] text-slate-500 tabular-nums">
                          {anx.tamanho} • Anexado em {anx.dataUpload}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {/* Mover entre pastas */}
                      {pastas.length > 0 && (
                        <select
                          aria-label={`Mover ${anx.nome} para pasta`}
                          value={resolverPastaArquivo(anx)}
                          onChange={(e) => handleMoverArquivo(anx.id, e.target.value)}
                          className="text-[11px] p-1 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <option value={ROOT_FOLDER_ID}>Arquivo (raiz)</option>
                          {pastas.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nome}
                            </option>
                          ))}
                        </select>
                      )}

                      {anx.url ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewAnexo(anx)}
                            title="Visualizar arquivo"
                            aria-label={`Visualizar ${anx.nome}`}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={anx.url}
                            download={anx.nome}
                            title="Baixar arquivo"
                            aria-label={`Baixar ${anx.nome}`}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            showToast(
                              anx.tamanho === '0 B'
                                ? 'Este item foi registrado sem conteúdo (pasta arrastada antes da atualização ou arquivo de 0 B). Exclua-o e reimporte a pasta.'
                                : 'Arquivo acima de 3 MB foi salvo apenas como registro. Reanexe um arquivo menor (até 3 MB) para abrir ou baixar.',
                              'info'
                            )
                          }
                          className="px-2 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] font-semibold text-amber-800 dark:text-amber-300 cursor-pointer"
                        >
                          {anx.tamanho === '0 B' ? 'Sem conteúdo (0 B) — Reimporte a pasta' : 'Sem conteúdo (> 3 MB)'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoverArquivo(anx.id)}
                        title="Excluir arquivo"
                        aria-label={`Excluir ${anx.nome}`}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            subpastasDoDiretorio.length === 0 && (
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
                <UploadCloud className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Pasta "{breadcrumb[breadcrumb.length - 1].nome}" vazia
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Crie subpastas em <strong>Nova Pasta</strong>, clique em <strong>Anexar documento</strong>, <strong>Importar Pasta</strong>, arraste arquivos ou pastas inteiras para cá ou cole com <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px]">Ctrl+V</kbd>.
                </p>
              </div>
            )
          )}
            </>
          )}
        </div>
      </div>

      {/* Modal de conflito ao reimportar arquivos já existentes */}
      {conflitoImportacao && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConflitoImportacao(null)}
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#151921] rounded-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Arquivos já existentes na pasta
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {conflitoImportacao.duplicadosNomes.length}{' '}
                {conflitoImportacao.duplicadosNomes.length === 1 ? 'arquivo já existe' : 'arquivos já existem'} no destino:
              </p>
            </div>

            <ul className="text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1 text-slate-700 dark:text-slate-300 max-h-36 overflow-y-auto">
              {conflitoImportacao.duplicadosNomes.slice(0, 6).map((nome, idx) => (
                <li key={`dup-${idx}`} className="truncate">• {nome}</li>
              ))}
              {conflitoImportacao.duplicadosNomes.length > 6 && (
                <li className="text-slate-500 font-semibold">
                  + {conflitoImportacao.duplicadosNomes.length - 6} outro(s) arquivo(s)...
                </li>
              )}
            </ul>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const dados = conflitoImportacao;
                  setConflitoImportacao(null);
                  executarUploadLotes({
                    itens: dados.itensTodos,
                    pastasAtualizadas: dados.pastasAtualizadas,
                    pastasCriadasIds: dados.pastasCriadasIds,
                    primeiraPastaAbrir: dados.primeiraPastaAbrir,
                    etiquetaBase: dados.etiquetaBase,
                    sobrepor: true
                  });
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Sobrepor existentes ({conflitoImportacao.itensTodos.length}{' '}
                {conflitoImportacao.itensTodos.length === 1 ? 'arquivo' : 'arquivos'})
              </button>

              <button
                type="button"
                onClick={() => {
                  const dados = conflitoImportacao;
                  setConflitoImportacao(null);
                  if (dados.itensNovos.length === 0) {
                    if (dados.pastasCriadasIds.length > 0) {
                      onChangeRef.current({
                        ...contratoRef.current,
                        pastasDigitais: dados.pastasAtualizadas
                      });
                    }
                    showToast('Todos os arquivos já existem na pasta. Nenhum repetido foi copiado.', 'info');
                    return;
                  }
                  executarUploadLotes({
                    itens: dados.itensNovos,
                    pastasAtualizadas: dados.pastasAtualizadas,
                    pastasCriadasIds: dados.pastasCriadasIds,
                    primeiraPastaAbrir: dados.primeiraPastaAbrir,
                    etiquetaBase: dados.etiquetaBase,
                    sobrepor: false
                  });
                }}
                className="w-full px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Copiar apenas os diferentes ({conflitoImportacao.itensNovos.length}{' '}
                {conflitoImportacao.itensNovos.length === 1 ? 'novo' : 'novos'})
              </button>

              <button
                type="button"
                onClick={() => setConflitoImportacao(null)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal simples de visualização inline */}
      {previewAnexo && previewAnexo.url && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewAnexo(null)}
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#151921] rounded-xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {previewAnexo.nome}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewAnexo.url}
                  download={previewAnexo.nome}
                  className="px-2.5 py-1 rounded bg-[#B91C1C] text-white text-xs font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAnexo(null)}
                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-100 dark:bg-[#0D1014]">
              {previewAnexo.tipoMime?.startsWith('image/') ? (
                <img src={previewAnexo.url} alt={previewAnexo.nome} className="max-h-[72vh] object-contain rounded" />
              ) : (
                <iframe
                  title={previewAnexo.nome}
                  src={previewAnexo.url}
                  className="w-full h-[70vh] rounded bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
