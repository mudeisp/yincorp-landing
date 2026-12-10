# Motor editorial Yincorp

PR independente. O motor funciona offline, com entrada explícita de evidências e journal append-only. Os PRs #142 e #143 continuam separados. Não há deploy de rota, edição na fonte, escrita em Supabase ou publicação automática.

## Ordem de trabalho

1. Revisar o payload detalhado da fonte com acesso oficial somente leitura. Comparar sua identidade e revisão com a resposta de listagem e webhook. Registrar origem, caminho no payload, horário e resultado da consulta. Ausência de acesso, HTTP 403 ou descrição vazia na projeção local mantém o status de revisão da fonte. Nenhum desses sinais prova que o original não existe.
2. Se encontrou descrição original, preservar o texto e o hash do original. Caso contenha dado de contato, link ou HTML bruto, encaminhar à revisão e conservar o original na fonte autorizada. O motor não troca esse original por um texto gerado.
3. Se a ausência no payload detalhado foi confirmada, usar apenas os fatos verificáveis da unidade, com origem por campo. O gerador determinístico aceita um vocabulário explícito de diferenciais. Características de condomínio exigem evidência própria e ficam fora do vocabulário desta versão. Preço, disponibilidade e condições continuam no catálogo comercial. Não existe meta de caracteres.
4. Revisar o rascunho, foto, identidade e disponibilidade. A revisão comercial e a decisão de indexação pertencem à política proposta no PR #143. Nenhuma saída do motor significa aprovação de publicação.

## Journal local

`runEditorialBatch(records, path)` recebe um lote de entradas consultadas e mantém a trilha por UUID e modalidade. Cada edição tem número, hash, hash anterior, versão do motor, fingerprint e evidência da fonte. Uma edição idêntica não produz nova revisão. Textos idênticos após normalização são sinalizados antes de revisão. Um bloqueio exclusivo impede dois escritores do mesmo journal local. Arquivos de evidência e journal ficam fora do Git. O journal local se destina ao dry run; o rollout deve usar armazenamento transacional e acesso segregado.

Use `node --test scripts/editorial-engine.test.mjs`. Os casos cobrem fonte ainda não consultada, prioridade do texto original, fatos insuficientes, conteúdo suspeito, duplicidade e cadeia de versões. Dados e PDFs do fornecedor permanecem nos sistemas autorizados.

## Critérios dos lotes

- Aprovar primeiro as URLs históricas em ordem de cliques e impressões. O identificador do fornecedor, o UUID, o caminho original e a modalidade devem convergir. Confirmar disponibilidade comercial com evidência e validade.
- Atender com 200/noindex quando a página tem autorização comercial e aguarda aprovação editorial. Canonical é a URL histórica. Liberação ao sitemap depende de revisão visual e editorial, nenhuma ambiguidade de identidade, preço/modalidade confirmados e links internos válidos.
- Após o lote histórico, comparar Brooklin, Moema, Campo Belo e Itaim Bibi por registros aprovados e mídia verificada. A quantidade de cadastro bruto informa o esforço de recuperação. Prioridade comercial depende da equipe Yincorp.
- Monitorar status HTTP, canônica e noindex, descadastro, descoberta/indexação no Search Console, impressões e cliques, e leads com UUID + modalidade + origem orgânica. Se a disponibilidade for revogada ou houver nova quebra de URL, suspender o lote e restaurar o manifesto anterior. Preservar as identidades e a trilha de revisões.
