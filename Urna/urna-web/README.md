# Urna IBRC

Aplicação Next.js para votação da IBRC, com votos anônimos persistidos no PostgreSQL do Neon.

## Requisitos

- Node.js 20 ou superior
- Uma base PostgreSQL no Neon

## Configuração local

Instale as dependências:

```bash
npm install
```

Crie o arquivo de ambiente local:

```bash
cp .env.example .env.local
```

Defina `DATABASE_URL` em `.env.local` com a string de conexão do Neon. Esse arquivo é ignorado pelo Git e a variável não deve usar o prefixo `NEXT_PUBLIC_`.

## Banco de dados

Execute o arquivo `drizzle/0000_create_ballots.sql` no SQL Editor do Neon. A migração cria as tabelas `ballots` e `ballot_votes`, que armazenam cédulas anônimas e um voto por cargo.

## Desenvolvimento

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## Verificação

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

## Configuração da eleição

Cargos e candidatos são mantidos em `src/constants/etapas.ts`. Cada cargo e candidato possui um ID estável usado na persistência, enquanto o nome exibido pode ser ajustado no código.

Os resultados em `/resultado` são carregados do Neon e consideram apenas cédulas concluídas. O PDF é gerado no navegador com os resultados retornados pela API.

A tela `/resultado` tem o botão **Zerar votos**, que apaga todas as cédulas depois de confirmar com `ZERAR` e a senha de administrador. Use-o só quando ninguém estiver votando: uma cédula em andamento é apagada e a urna mostra erro no cargo seguinte.
