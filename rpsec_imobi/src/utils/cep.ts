export interface EnderecoViaCep {
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
  complemento?: string;
}

/**
 * Consulta endereço automático via API dos Correios / ViaCEP com fallback para BrasilAPI.
 * Retorna null se o CEP tiver menos de 8 dígitos ou não for encontrado.
 */
export async function buscarEnderecoPorCep(cep: string): Promise<EnderecoViaCep | null> {
  const limpo = (cep || '').replace(/\D/g, '');
  if (limpo.length !== 8) return null;

  try {
    const resp = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
    if (resp.ok) {
      const data = await resp.json();
      if (!data.erro) {
        const cidadeUf = data.localidade
          ? `${data.localidade}${data.uf ? `/${data.uf}` : ''}`
          : '';
        return {
          logradouro: data.logradouro || '',
          bairro: data.bairro || '',
          cidade: cidadeUf,
          uf: data.uf || '',
          complemento: data.complemento || ''
        };
      }
    }
  } catch {
    // Fallback para BrasilAPI abaixo
  }

  try {
    const respFallback = await fetch(`https://brasilapi.com.br/api/cep/v1/${limpo}`);
    if (respFallback.ok) {
      const data = await respFallback.json();
      const cidadeUf = data.city
        ? `${data.city}${data.state ? `/${data.state}` : ''}`
        : '';
      return {
        logradouro: data.street || '',
        bairro: data.neighborhood || '',
        cidade: cidadeUf,
        uf: data.state || ''
      };
    }
  } catch {
    return null;
  }

  return null;
}
