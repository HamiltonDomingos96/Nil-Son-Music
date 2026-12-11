import { GENRES_LIST } from '../data/mockData';
import type { GenreCategory } from '../types';
import { ensureSupabaseClient } from './supabase';

export interface SupabaseGenreRow {
  id: string;
  name: string;
  slug: string;
  created_at?: string;
}

export type GenresLoadErrorType = 'none' | 'connection' | 'rls' | 'schema' | 'unknown';

export interface FetchGenresResult {
  ok: boolean;
  genres: GenreCategory[];
  source: 'supabase' | 'empty' | 'fallback';
  status?: number;
  errorMessage: string | null;
  errorType: GenresLoadErrorType;
}

const DEFAULT_GENRE_COLOR = '#202020';

function normalizeGenreKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveGenreVisualMetadata(name: string, slug: string): Pick<
  GenreCategory,
  'color' | 'description' | 'imageUrl'
> {
  const normalizedSlug = normalizeGenreKey(slug);
  const normalizedName = normalizeGenreKey(name);

  const match = GENRES_LIST.find((item) => {
    const itemId = normalizeGenreKey(item.id);
    const itemName = normalizeGenreKey(item.name);
    return (
      (normalizedSlug && (itemId === normalizedSlug || itemName === normalizedSlug)) ||
      (normalizedName && (itemId === normalizedName || itemName === normalizedName))
    );
  });

  if (match) {
    return {
      color: match.color,
      description: match.description,
      imageUrl: match.imageUrl,
    };
  }

  return {
    color: DEFAULT_GENRE_COLOR,
  };
}

function classifySupabaseError(
  error: { code?: string; message?: string },
  status?: number
): { errorType: GenresLoadErrorType; errorMessage: string } {
  const code = String(error.code || '').toUpperCase();
  const message = String(error.message || '');

  if (code === '42501' || status === 401 || status === 403 || /permission|rls|policy/i.test(message)) {
    return {
      errorType: 'rls',
      errorMessage: 'Permissão insuficiente (RLS) para consultar os géneros musicais.',
    };
  }

  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42703' ||
    /relation .* does not exist|column .* does not exist/i.test(message)
  ) {
    return {
      errorType: 'schema',
      errorMessage: 'Estrutura da tabela de géneros indisponível no Supabase.',
    };
  }

  if (/fetch|network|timeout|failed to fetch|econnrefused/i.test(message) || status === 0) {
    return {
      errorType: 'connection',
      errorMessage: 'Falha de ligação ao consultar os géneros musicais.',
    };
  }

  return {
    errorType: 'unknown',
    errorMessage: 'Não foi possível carregar os géneros musicais neste momento.',
  };
}

export function mapSupabaseGenreToCategory(row: SupabaseGenreRow): GenreCategory {
  const name = String(row.name || '').trim();
  const slug = String(row.slug || normalizeGenreKey(name)).trim();
  const visual = resolveGenreVisualMetadata(name, slug);

  return {
    id: String(row.id),
    name,
    slug,
    color: visual.color,
    trackCount: 0,
    description: visual.description,
    imageUrl: visual.imageUrl,
  };
}

export async function fetchPublicGenres(): Promise<FetchGenresResult> {
  const client = await ensureSupabaseClient();

  if (!client) {
    return {
      ok: false,
      genres: [],
      source: 'fallback',
      errorMessage: 'Cliente Supabase indisponível para carregar os géneros musicais.',
      errorType: 'connection',
    };
  }

  try {
    const { data, error, status } = await client
      .from('genres')
      .select('id, name, slug, created_at')
      .order('name', { ascending: true });

    if (error) {
      const classified = classifySupabaseError(error, status);
      return {
        ok: false,
        genres: [],
        source: 'fallback',
        status,
        errorMessage: classified.errorMessage,
        errorType: classified.errorType,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseGenreRow[]) : [];
    const mapped = rows
      .filter((row) => Boolean(row && row.id && row.name))
      .map(mapSupabaseGenreToCategory);

    if (mapped.length === 0) {
      return {
        ok: true,
        genres: [],
        source: 'empty',
        status,
        errorMessage: null,
        errorType: 'none',
      };
    }

    return {
      ok: true,
      genres: mapped,
      source: 'supabase',
      status,
      errorMessage: null,
      errorType: 'none',
    };
  } catch (err: any) {
    const classified = classifySupabaseError({ message: err?.message || String(err) });
    return {
      ok: false,
      genres: [],
      source: 'fallback',
      errorMessage: classified.errorMessage,
      errorType: classified.errorType,
    };
  }
}
