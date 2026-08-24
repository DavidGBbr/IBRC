# Persistência da Urna IBRC com Neon — Design

## Objetivo

Migrar a origem dos votos da urna IBRC de `localStorage` para PostgreSQL hospedado no Neon, mantendo a experiência atual de votação em Next.js e disponibilizando resultados agregados centralizados para todos os dispositivos.

## Premissas e escopo

- Cada eleitor usa seu próprio dispositivo.
- A votação é anônima; não haverá autenticação ou identificação do eleitor nesta etapa.
- Uma cédula representa uma participação completa, com um voto para cada cargo configurado em `ETAPAS`.
- Os votos de uma cédula são gravados progressivamente, mas resultados só consideram cédulas concluídas.
- A rota `/resultado` continuará acessível como no projeto atual, sem uma camada de autenticação nova.
- O PDF continuará sendo gerado no navegador com `jsPDF`.
- A URL não carregará mais o conteúdo dos votos; resultados serão consultados do servidor.

## Abordagens consideradas

### Prisma

Oferece uma experiência de schema e migrações bastante guiada, mas adiciona um cliente gerado e mais configuração para um modelo pequeno.

### Drizzle ORM — escolhida

Mantém o schema próximo do SQL, funciona bem com PostgreSQL/Neon e exige pouca infraestrutura. A aplicação usará `drizzle-orm` com `@neondatabase/serverless` em rotas Node.js do Next.js.

### SQL direto

Reduz dependências, mas espalha consultas e validações manuais pelo código, dificultando a manutenção e a evolução do schema.

## Arquitetura

### Camada de dados

O módulo `src/db/index.ts` cria um pool Node.js usando exclusivamente `process.env.DATABASE_URL` e o driver `neon-serverless`, que permite transações. O módulo `src/db/schema.ts` declara as tabelas e os tipos Drizzle. A migração SQL cria as mesmas estruturas no Neon.

As tabelas serão:

```sql
ballots (
  id uuid primary key,
  status text not null check (status in ('in_progress', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz null
)

ballot_votes (
  id uuid primary key,
  ballot_id uuid not null references ballots(id) on delete cascade,
  stage_name text not null,
  selected_candidates text[] not null default '{}',
  is_blank boolean not null default false,
  created_at timestamptz not null default now(),
  unique (ballot_id, stage_name)
)
```

O servidor valida o cargo, os candidatos, os limites mínimo/máximo e a coerência entre voto em branco e candidatos selecionados usando a configuração central `ETAPAS`. A restrição única impede duas gravações para o mesmo cargo dentro da mesma cédula.

Cada cargo e candidato terá um `id` estável em `ETAPAS`; o texto exibido ao eleitor ficará separado do identificador persistido. `ballot_votes.stage_id` e `selected_candidates` armazenarão esses IDs, evitando acoplar os votos a mudanças de grafia ou numeração visual.

### Registro de votos

Ao confirmar a primeira etapa, o cliente chama `POST /api/votes` sem `ballotId`; o servidor cria uma cédula `in_progress` e grava a etapa. Nas etapas seguintes, o cliente envia o mesmo `ballotId`. Na última etapa, o servidor grava o voto e altera a cédula para `completed` dentro de uma transação.

O retorno de sucesso contém `{ ballotId, completed }`. A tela mantém apenas o identificador da cédula em memória durante a sessão. Se uma chamada falhar, a etapa não avança e o usuário recebe uma mensagem de erro para tentar novamente.

### Resultados

`GET /api/results` consulta apenas `ballots.status = 'completed'` e agrega candidatos selecionados e votos em branco por `stage_name`. O servidor devolve uma estrutura compatível com a tela de resultados:

```ts
type Results = Record<string, Record<string, number>>;
```

Cada cargo sempre aparece, mesmo quando ainda não há votos, e cada candidato configurado em `ETAPAS` aparece com contagem zero quando necessário.

### Cliente Next.js

- `src/app/page.tsx` deixa de gravar votos em `localStorage` e de calcular resultado localmente.
- A confirmação de cada etapa faz uma chamada para a API e só chama `proximo()` após resposta bem-sucedida.
- Ao terminar, a mensagem de finalização permanece; a opção de reiniciar limpa o estado local da tela, sem apagar dados persistidos.
- `src/app/resultado/page.tsx` busca `/api/results` no carregamento e renderiza o resultado centralizado.
- O atalho `Ctrl+R` navega para `/resultado`; ele não transporta JSON pela query string.

## Segurança e configuração

- A string fornecida pelo usuário será colocada em `.env.local`, que não será versionado.
- `.env.example` conterá apenas `DATABASE_URL=` sem segredo.
- O cliente nunca terá acesso a `DATABASE_URL`; apenas os route handlers no servidor importarão a conexão.
- Erros internos do banco serão registrados no servidor e expostos ao cliente apenas como mensagens genéricas.

## Tratamento de erros

- Payload ausente ou inválido retorna HTTP 400.
- Cargo ou candidato fora de `ETAPAS` retorna HTTP 400.
- `ballotId` inexistente ou já concluído retorna HTTP 409/400 conforme o caso.
- Falhas de banco retornam HTTP 500 com mensagem genérica.
- A UI bloqueia o avanço enquanto a requisição está pendente e reabilita os controles após erro.

## Verificação

- Testes unitários das validações de payload e da agregação de resultados.
- Lint e TypeScript via `npm run lint` e `npm run build`.
- Smoke test local com `DATABASE_URL` configurada: registrar uma cédula completa, consultar `/api/results`, confirmar a contagem e gerar o PDF.
- Verificação de que nenhum segredo aparece em arquivos versionados e de que o resultado não depende de query string ou `localStorage`.
