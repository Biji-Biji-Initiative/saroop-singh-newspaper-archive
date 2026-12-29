export interface Article {
  slug: string
  title: string
  date?: string
  /** No date is printed, but the text itself says it was written on or soon after this day. */
  placed?: string
  date_text?: string
  source?: string
  publication?: string
  page?: number
  location?: string
  people?: string[]
  events?: string[]
  category?: string
  tags?: string[]
  image?: string
  /** A second scan, when the first one does not hold the whole article. */
  second_image?: string
  /** What the second scan adds, in one or two sentences. */
  second_note?: string
  content: string
  layout?: string
  permalink?: string
  /** The headline as the newspaper printed it. */
  headline?: string
  /** One sentence on why this clipping is here. */
  summary?: string
  /** What the scan leaves open, in plain words. */
  doubts?: string[]
  /** The same article on the library's own site. */
  source_url?: string
}

export interface ArticleMetadata {
  slug: string
  title: string
  date?: string
  date_text?: string
  source?: string
  publication?: string
  page?: number
  location?: string
  people?: string[]
  events?: string[]
  category?: string
  tags?: string[]
  image?: string
}

export interface SearchOptions {
  query?: string
  people?: string[]
  sources?: string[]
  locations?: string[]
  tags?: string[]
  categories?: string[]
  dateFrom?: string
  dateTo?: string
}

export interface SortOptions {
  field: 'date' | 'title' | 'source'
  direction: 'asc' | 'desc'
}

export interface FilterCounts {
  sources: Record<string, number>
  people: Record<string, number>
  locations: Record<string, number>
  tags: Record<string, number>
  categories: Record<string, number>
}

export interface ArticleSearchResult {
  articles: ArticleMetadata[]
  total: number
  filters: FilterCounts
}