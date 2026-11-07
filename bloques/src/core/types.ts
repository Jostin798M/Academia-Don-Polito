// Modelo de datos. Sigue el de Notion (docs/ANALISIS.md §2): todo es un registro
// con id, versión y punteros parent/content.

export type ID = string;

/** Marca de texto enriquecido, mismo formato que Notion: ["b"], ["a", url]… */
export type Mark =
  | ["b"] // negrita
  | ["i"] // cursiva
  | ["_"] // subrayado
  | ["s"] // tachado
  | ["c"] // código en línea
  | ["a", string] // enlace
  | ["h", Color] // color de texto o fondo ("red", "red_background")
  | ["p", ID] // mención de página (el texto es "‣")
  | ["d", string] // mención de fecha (ISO); el texto es "‣"
  | ["e", string]; // ecuación en línea; el texto es "⁍"

export type Segment = [string] | [string, Mark[]];
export type RichText = Segment[];

export const TEXT_COLORS = [
  "default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red",
] as const;
export type BaseColor = (typeof TEXT_COLORS)[number];
export type Color = BaseColor | `${Exclude<BaseColor, "default">}_background`;

export type BlockType =
  | "text"
  | "header"
  | "sub_header"
  | "sub_sub_header"
  | "bulleted_list"
  | "numbered_list"
  | "to_do"
  | "toggle"
  | "quote"
  | "callout"
  | "divider"
  | "code"
  | "equation"
  | "image"
  | "bookmark"
  | "video"
  | "page"
  | "alias" // enlace a otra página
  | "table_of_contents"
  | "sheet" // hoja de cálculo con fórmulas y gráficos
  | "canvas" // lienzo de dibujo a mano alzada
  | "data_structure" // arreglos, listas, árboles, grafos… dibujados desde un texto
  | "stat_chart" // gráficos estadísticos (histograma, caja, Pareto…) con su tabla de datos
  | "column_list" // fila de columnas: sus hijos son bloques `column`
  | "column" // una columna; su ancho relativo está en format.column_ratio
  | "collection_view" // base de datos en línea
  | "collection_view_page"; // base de datos a página completa

export type ParentTable = "block" | "collection" | "space";

export interface BlockFormat {
  page_icon?: string;
  page_cover?: string; // "gradient:N" | "color:<css>" | url
  page_cover_position?: number; // 0..1
  page_full_width?: boolean;
  page_small_text?: boolean;
  page_font?: "default" | "serif" | "mono";
  page_locked?: boolean;
  block_color?: Color;
  callout_icon?: string;
  code_language?: string;
  code_wrap?: boolean;
  toggle_open?: boolean; // estado de UI persistido, como en Notion
  display_source?: string; // imagen, vídeo, marcador
  block_width?: number; // ancho de imagen en px
  alias_pointer?: ID;
  column_ratio?: number; // fracción del ancho de la fila de columnas (suman 1)
  pizarra?: boolean; // página que se abre como pizarra: lienzo entero con tarjetas de bloques
  // Tarjeta de pizarra que solo muestra un apunte o un ejercicio; bloqueada no se desplaza y se dibuja encima.
  ref?: { tipo: "apunte" | "ejercicio"; id: string; bloqueado?: boolean; scroll?: number; zoom?: number; ejercicio?: CopiaEjercicio };
  pz?: { x: number; y: number; w: number; h?: number; z?: number }; // posición de una tarjeta en la pizarra
  // BD a página completa: se abre la fila como vista lateral o como página
  open_rows_as?: "peek" | "page";
}

export interface Block {
  id: ID;
  table: "block";
  type: BlockType;
  properties: Record<string, unknown> & { title?: RichText };
  content: ID[];
  parent_id: ID;
  parent_table: ParentTable;
  format: BlockFormat;
  version: number;
  created_time: number;
  last_edited_time: number;
  alive: boolean;
  /** Bloques de BD: la colección y sus vistas */
  collection_id?: ID;
  view_ids?: ID[];
  /** Cuándo se envió a la papelera (para listarla por fecha) */
  trashed_time?: number;
}

export type PropertyType =
  | "title"
  | "text"
  | "number"
  | "select"
  | "multi_select"
  | "status"
  | "date"
  | "checkbox"
  | "url"
  | "email"
  | "phone_number"
  | "formula"
  | "relation"
  | "created_time"
  | "last_edited_time";

export interface SelectOption {
  id: ID;
  value: string;
  color: BaseColor;
  /** Solo para status */
  group?: "todo" | "in_progress" | "complete";
}

export type NumberFormat =
  | "number"
  | "number_with_commas"
  | "percent"
  | "dollar"
  | "euro"
  | "pound"
  | "yen"
  | "peso";

export interface PropertySchema {
  name: string;
  type: PropertyType;
  options?: SelectOption[];
  number_format?: NumberFormat;
  formula?: string;
  relation_collection?: ID;
  date_format?: "relative" | "full" | "short" | "iso";
}

export interface Collection {
  id: ID;
  table: "collection";
  name: RichText;
  icon?: string;
  /** propId → esquema. Siempre hay una propiedad "title". */
  schema: Record<string, PropertySchema>;
  parent_id: ID; // bloque collection_view(_page)
  version: number;
  alive: boolean;
  created_time: number;
  last_edited_time: number;
}

export type ViewType = "table" | "board" | "list" | "gallery" | "calendar";

export type FilterOp =
  | "is"
  | "is_not"
  | "contains"
  | "does_not_contain"
  | "starts_with"
  | "ends_with"
  | "is_empty"
  | "is_not_empty"
  | "gt"
  | "lt"
  | "gte"
  | "lte"
  | "before"
  | "after"
  | "on_or_before"
  | "on_or_after"
  | "checked"
  | "unchecked";

export interface Filter {
  property: string;
  op: FilterOp;
  value?: unknown;
}

export interface FilterGroup {
  operator: "and" | "or";
  filters: (Filter | FilterGroup)[];
}

export interface Sort {
  property: string;
  direction: "ascending" | "descending";
}

export type Aggregation =
  | "none"
  | "count_all"
  | "count_values"
  | "count_unique"
  | "count_empty"
  | "count_not_empty"
  | "percent_empty"
  | "percent_not_empty"
  | "sum"
  | "average"
  | "median"
  | "min"
  | "max"
  | "range"
  | "checked"
  | "unchecked"
  | "percent_checked"
  | "earliest"
  | "latest";

export interface ViewProperty {
  property: string;
  visible: boolean;
  width?: number;
}

export interface CollectionView {
  id: ID;
  table: "collection_view";
  type: ViewType;
  name: string;
  parent_id: ID;
  query: {
    filter?: FilterGroup;
    sort?: Sort[];
    group_by?: string;
    calendar_by?: string;
    hide_empty_groups?: boolean;
  };
  format: {
    properties?: ViewProperty[];
    aggregations?: Record<string, Aggregation>;
    gallery_cover?: "none" | "page_cover" | "page_content";
    card_size?: "small" | "medium" | "large";
    wrap_cells?: boolean;
  };
  version: number;
  alive: boolean;
  created_time: number;
  last_edited_time: number;
}

export interface Space {
  id: ID;
  table: "space";
  name: string;
  icon?: string;
  /** Orden de las páginas raíz de la barra lateral */
  pages: ID[];
  favorites: ID[];
  version: number;
  alive: boolean;
  created_time: number;
  last_edited_time: number;
}

/** Enunciado que la pizarra lleva consigo: lo ve el estudiante aunque el tema aún no esté publicado. Sin soluciones ni casos. */
export interface CopiaEjercicio {
  tema: string;
  nivel: string;
  titulo: string;
  enunciado: string;
  codigoDado?: string;
  inicial?: string;
  archivos?: Record<string, string>;
  llamadas?: string;
}

export type AnyRecord = Block | Collection | CollectionView | Space;
export type Table = AnyRecord["table"];

export interface RecordMap {
  block: Map<ID, Block>;
  collection: Map<ID, Collection>;
  collection_view: Map<ID, CollectionView>;
  space: Map<ID, Space>;
}

export type TableRecord<T extends Table> = T extends "block"
  ? Block
  : T extends "collection"
    ? Collection
    : T extends "collection_view"
      ? CollectionView
      : Space;

export const TABLES: Table[] = ["block", "collection", "collection_view", "space"];
