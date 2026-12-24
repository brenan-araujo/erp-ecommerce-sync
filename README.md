# ERP → E-commerce Sync (Delta MD5)

> **Demo Sanitizada de Portfólio** — Motor de sincronização incremental entre ERP e loja virtual em **Node.js 22 + TypeScript + Express + SQLite (`node:sqlite` nativo) + node-cron**, construído com adapters desacoplados (`ErpProvider` / `EcommerceProvider`) e mocks completos para rodar sem dependências externas.

---

## O Que Este Projeto Demonstra

- **Delta Sync por Hash MD5 Canônico:** Ordena recursivamente as chaves do payload e só envia requisições `UPDATE` para a loja quando algum atributo realmente mudou — poupando banda e rate-limit de APIs.
- **Vigência Automática de Promoções:** Publica ou limpa `sale_price` comparando a janela `[offerStartDate, offerEndDate]`.
- **Regras de Estoque Virtual:** Trata flags de estoque ilimitado (`unlimitedQuantity`) e sincroniza rascunho/publicação automaticamente.
- **Persistência Leve & Confiável:** Rastreia mapeamento `erp_sku_id ↔ store_product_id`, hash MD5 e logs estruturados (`sync_log`) em SQLite WAL nativo do Node 22.
- **Arquitetura Plugável:** Troque `MockErpProvider` / `MockStoreProvider` por conectores reais (Oracle, TOTVS, WooCommerce, Shopify, Mercado Livre) sem tocar no motor de sincronização.

```mermaid
flowchart LR
  ERP["ErpProvider (Mock / ERP Real)"] --> ENG["Sync Engine (Delta MD5 + Vigência Promo)"]
  DB[("SQLite (product_map + sync_log)")] <--> ENG
  ENG --> STORE["EcommerceProvider (Mock / WooCommerce / ML)"]
  CRON["node-cron + Express API"] --> ENG
```

---

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Executar demonstração completa de Delta Sync no terminal
npm run demo

# 3. Rodar testes automatizados (node:test nativo)
npm test

# 4. Iniciar servidor HTTP + agendador Cron
npm run dev
```

Endpoints locais: `GET /status`, `GET /logs`, `GET /products`, `POST /sync/products`, `POST /sync/stock`.
