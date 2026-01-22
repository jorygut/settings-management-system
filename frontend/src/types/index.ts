export interface Settings {
  uid: string;
  data: unknown;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse {
  items: Settings[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
