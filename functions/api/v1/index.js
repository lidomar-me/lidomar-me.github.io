import { resp } from './_api.js';
// Apresentação da API (não precisa de chave)
export const onRequestGet = () => resp({
  api: 'Lidomar · API de música', versao: 1, site: 'https://lidomar.art',
  chave: 'obrigatória: cabeçalho X-API-Key: lid_... (ou ?chave=lid_...). Peça a sua ao artista.',
  rotas: {
    'GET /api/v1/albuns': 'lista de álbuns (filtro opcional ?status=publicado|em-breve)',
    'GET /api/v1/albuns/{slug}': 'álbum com todas as faixas, letras e descritivos',
    'GET /api/v1/faixas/{id}': 'uma faixa (id = slug-do-album:numero, ex.: abrigo-e-vendaval:2)',
    'GET /api/v1/playlists': 'playlists com as faixas',
    'GET /api/v1/busca?q=texto': 'busca por nome de faixa ou álbum'
  },
  faixa: { audio: 'MP3 da música completa (null se ainda não lançada)', previa: 'trecho, quando só há prévia', letra: 'texto', letra_sincronizada: '[{inicio, fim, texto}] em segundos' },
  uso: 'Exiba o crédito "Lidomar" e o link da página da faixa. As letras e o áudio são obras do artista.'
});
