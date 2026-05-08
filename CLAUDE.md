# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Visão Geral do Projeto

**Dashboard Fábrica de Software** é um dashboard executivo para acompanhamento de operações de fábrica de software. Oferece visibilidade em tempo real sobre especificações funcionais (EF), itens de desenvolvimento (DEV), capacidade de recursos e gestão de defeitos por frente funcional.

A aplicação é um único arquivo HTML que lê planilhas Excel (.xlsx) e renderiza gráficos e métricas interativas usando Chart.js e SheetJS.

## Stack Tecnológica

- **Frontend**: HTML5 + ES6 vanilla (sem build tool, aplicação em arquivo único)
- **Leitura de Dados**: SheetJS (XLSX) para parsing de planilhas Excel
- **Gráficos**: Chart.js com chartjs-plugin-datalabels
- **Estilização**: CSS3 com design tokens SAP Fiori
- **Idioma**: Português (pt-BR)

## Estrutura do Projeto

```
dashboard-fabrica-transformacao/
├── Source-HTML/
│   ├── fabrica-dashboard-v5.html    (Aplicação principal - 2951 linhas)
│   └── Fabrica_-_Base.xlsx          (Planilha de dados de exemplo)
└── CLAUDE.md
```

Toda a aplicação está contida no arquivo `fabrica-dashboard-v5.html`. Não há processo de build, package.json ou dependências externas além das bibliotecas carregadas via CDN.

## Como Executar

1. **Desenvolvimento local**: Abrir `fabrica-dashboard-v5.html` diretamente no navegador
   - O navegador tentará carregar `Fabrica_-_Base.xlsx` do mesmo diretório
   - Use o botão "Carregar planilha" para selecionar outro arquivo Excel

2. **Deploy**: Copiar `fabrica-dashboard-v5.html` para um servidor web
   - A constante `DEFAULT_XLSX_URL` no HTML controla o caminho padrão do arquivo

## Modelo de Dados e Mapeamento de Colunas

A aplicação espera uma planilha Excel com ao menos duas abas:

### Aba "Principal" (Dados Principais)
Colunas mapeadas em `COLUMN_MAP`:

```javascript
{
  frente: "Frente",
  efPlanejada: "EF - Planejada",
  efEntregue: "EF - Entregue",
  efStatus: "EF - Status",
  efAprovacao: "EF - Aprovação",
  devPlanejado: "DEV - Planejado",
  devEntregue: "DEV - Entregue",
  fabricaResponsavel: "Fábrica - Responsável",
  statusGeral: "Status",
  devStatus: "DEV - Status",
  horasPlanejadas: "Horas - Planejadas",
  esforcoCalm: "Esforço CALM"
}
```

Colunas adicionais utilizadas:
- `ID Funcionalidade`, `Funcionalidade` — identificação do item
- `DEV - CALM` — link para o sistema CALM
- `DEV - Fábrica` — data de entrega pela fábrica
- `Previstas da semana` / `Entregues na semana` — "X" marca itens da semana atual
- `EF - ID`, `EF - Responsável`, `EF - Comentário`

### Aba "CALM" (Rastreamento de Defeitos)
Colunas relevantes:
- `Tipo` — somente linhas com valor "Defeito" são processadas
- `Status` — status de encerramento
- `Responsável.1` ou `Responsável` — desenvolvedor responsável
- Campos de data: `Início`, `Conclusão planejada`, `Data de conclusão real`

### Filtros de Dados
- Linhas com `Status = "Não relevante"` são excluídas globalmente (tolerante a acentos, case-insensitive)
- O dropdown "Frente" filtra todos os dados pelo campo `CURRENT_FRENTE`
- Datas aceitam formato ISO (YYYY-MM-DD) e brasileiro (DD/MM/YYYY)

## Padrões Arquiteturais

### 1. Estado Global
```javascript
let ALL_ROWS = [];           // Todas as linhas carregadas
let HEADERS = [];            // Cabeçalhos do Excel
let DETAIL_HEADERS = [];     // Colunas visíveis no painel de detalhe
let CURRENT_FRENTE = "";     // Filtro ativo (vazio = todos)
let CALM_ROWS = [];          // Dados de defeitos
let CALM_BASE_URL = "";      // URL base para links CALM
```

### 2. Pipeline de Processamento de Dados
1. **Carregamento**: `handleFile()` / `handleXlsxFromUrl()` — lê o arquivo como ArrayBuffer
2. **Normalização**: `processWorkbook()` — parseia, normaliza cabeçalhos, converte datas e números, extrai hyperlinks, filtra "Não relevante"
3. **Renderização**: `buildAllSections()` — orquestra todos os `build*()` específicos usando `getActiveRows()` para aplicar `CURRENT_FRENTE`

### 3. Agrupamento e Métricas
- `groupBy(rows, keyAccessor)` — retorna `Map<string, Row[]>`
- `buildMetricsList()` — renderiza cards clicáveis com contagem e percentual; ordenação segue `STATUS_ORDER`
- Click nos cards chama `renderDetail()` para exibir as linhas correspondentes

### 4. Painel de Detalhe
```javascript
renderDetail(containerId, rows, description, uniqueKey)
```
Exibe tabela com colunas de `DETAIL_HEADERS`, suporta hyperlinks CALM e scroll horizontal. Somente um painel ativo por vez via `resetAllDetails()`.

### 5. Ciclo de Vida dos Gráficos
Instâncias Chart.js são armazenadas em variáveis globais (`recursosChartInstance`, `defeitosChartInstance`, etc.) e destruídas/recriadas a cada mudança de filtro para evitar vazamento de memória.

### 6. Tratamento de Datas
- `parseDateAny(v)` — aceita serial Excel, ISO e DD/MM/YYYY
- `toDateOnly()` — normaliza para meia-noite UTC antes de comparações
- `formatDateBR()` — formata para exibição no padrão brasileiro

### 7. Design System SAP Fiori
```css
--sap-primary: #0a6ed1       /* Azul */
--sap-good: #107e3e          /* Verde — status positivo */
--sap-bad: #bb0000           /* Vermelho — atrasado/NOK */
--sap-accent: #f0ab00        /* Âmbar — em andamento/alerta */
```

## Seções do Dashboard

| Seção | Função `build*()` | Descrição |
|---|---|---|
| Especificações Funcionais (EF) | `buildEfSections()` | Entrega e aprovação de EFs; gráficos por frente |
| Desenvolvimentos (DEV) | `buildDevSections()` | Execução de DEVs, fila e semana corrente |
| Capacidade / Recursos | `buildRecursosSection()` | Gráfico horizontal de dias até última entrega por recurso |
| Defeitos | `buildDefeitosSection()` | Defeitos abertos e fechados por categoria e desenvolvedor |

## Funções Críticas

| Função | Finalidade |
|---|---|
| `processWorkbook()` | Parsing principal do Excel |
| `buildAllSections()` | Orquestrador de renderização |
| `parseDateAny(v)` | Parsing de datas |
| `parseNumber(str)` | Parsing de números (aceita "." e ",") |
| `groupBy(rows, fn)` | Utilitário de agrupamento |
| `renderDetail(...)` | Renderização do painel de detalhe |
| `buildMetricsList(...)` | Renderização de cards de métricas |
| `normalizeHeader(h)` | Normalização tolerante a acentos |
| `createRecursosChart()` | Gráfico de barras horizontais de recursos |
| `createFrentesChart()` | Gráfico de barras empilhadas por frente |
