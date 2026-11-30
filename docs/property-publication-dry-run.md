# Motor nacional de publicação Yincorp

## Atual

Em yincorp-landing, `lib/seo-catalog.js` monta uma lista para sitemap e catálogo e também a usa para resolver `/imovel/`. Descrição curta, duplicidade textual e recorte de UF, portanto, influenciam a existência da rota. A locação usa `.portal-shared/rentals.js` e o pin de ynteligencia, consulta `rental_properties` e resolve `/alugar/imovel/:uuid` separadamente. O PR #142 muda a apresentação de venda e permanece independente.

## Proposta

| Responsabilidade | Contrato |
|---|---|
| Identidade | Registro por UUID e família, com caminho canônico imutável, aliases comprovados e retirada versionada. Não derive a identidade do título a cada consulta. |
| Disponibilidade | Estado do fornecedor e verificação operacional com fonte, horário e validade. O flag administrativo do cadastro permite triagem. Disponibilidade contraditória, vencida ou não confirmada exige validação. |
| Resolução | Consultar por UUID e família com projeção pública explícita. Buscar uma única linha, não escanear o catálogo. Caminho registrado e imóvel confirmado retornam 200, mesmo com descrição curta. |
| Catálogo | Praça aprovada e publicação comercial. Navegação por cidade, bairro e características confirmadas. Hubs abaixo do mínimo de inventário aguardam massa crítica. |
| Qualidade | Atributos verificáveis, foto inspecionada, suficiente diferenciação editorial, preço/modalidade coerentes, endereço público e checagem de duplicidade. |
| Indexação | Aprovação separada da publicação. Emitir canonical próprio. Somente as URLs canônicas com 200 e aprovadas compõem o sitemap por UF e família. O histórico atual permanece preservado durante a comparação. |
| Renderização | View model de venda e locação no layout do PR #142. Preservar identidade pública, mídia do próprio imóvel, modalidade, preço e contatos. Aplicar a mesma aproximação à locação depois que o PR #142 passar na revisão operacional. |

A versão atual deste PR é uma política executável em dry run. A função que resolve uma identidade registrada exercita o contrato em memória. A próxima integração deve ligar essa função a um registro persistente, ao leitor por UUID e ao renderer aprovado. A conexão com o tráfego público é uma mudança revisada separadamente. Rota especial, aliases Órulo e redirecionamentos 308 já em produção continuam com seu contrato. Em novos casos, use 301 exclusivamente para o mesmo imóvel com mudança comprovada. Use 404 para erro de identidade, ausência de autorização pública ou indisponibilidade não definitiva. Use 410 quando a retirada permanente tiver evidência registrada. Use 503 e Retry-After em falhas temporárias de fonte. Uma página comercial publicada que aguarda qualidade responde 200 e noindex, follow. Nenhuma categoria redireciona para a homepage.

## Enriquecimento rastreável

O gerador determinístico usa apenas campos estruturados. Ele grava uma proposta com versão, UUID, modalidade, campos de proveniência e hash, jamais um overwrite da descrição original. Na implementação persistente, guarde a data da observação, o ID da revisão e o histórico de aprovação. Regere em rascunho se os campos mudarem. Dados não informados são omitidos ou explicitamente indicados como não informados. Suíte, vaga, comodidade e disponibilidade nunca são deduzidas do nome nem de fotos. A qualidade passa por revisão de fotos e consistência semântica. Não estenda conteúdo artificialmente para atingir 200 caracteres. O limiar utilizado no dry run é um filtro conservador para comparar cenários.

Normalize acentos, pontuação e espaços para triagem de texto. Hash exato identifica textos repetidos, sem comprovar que são o mesmo imóvel. Compare referências do fornecedor, modalidade, localização autorizada, metragem e foto para suspeitas de unidade repetida. Preserve todos os UUIDs até confirmação. Proponha fusão de identidade apenas com decisão registrada e possibilidade de reversão.

## Integrações e liberação

1. Homologar #142 isoladamente na prévia autenticada. A captura local e a integração simulada já estão registradas. Exigir endpoint de homologação e dados sintéticos para validar persistência Supabase e entrega Resend. Conferir GA4 DebugView, ações de teste em Google Ads, Meta Pixel e CAPI com deduplicação pelo event_id e verificação de ausência de conversão produtiva. Validar o UUID e a referência do fornecedor no cliente, no lead, nos eventos e no WhatsApp, com UTMs e click IDs quando presentes.
2. Publicar uma coorte piloto por lista explícita de UUIDs e autorização comercial verificada. Começar por URL histórica com evidência de cliques. Publicar 200/noindex, monitorar 404, registros de contato e disponibilidade. A primeira coorte deve incluir a revenda histórica aprovada e locação com ambos os sistemas.
3. Aprovar indexação das unidades revisadas, em lotes por cidade. Comparar sitemap e canonicals contra o baseline; alertar para perdas nas URLs já existentes, soft 404 e conflitos de identidade. Após estabilidade, expandir a decisão de catálogo e indexação para o restante do estado e, depois, para novas UFs.
4. Rollback: desligar a coorte e restaurar a versão anterior do manifesto/sitemap, preservando o registro de identidades. Se necessário reverter o merge ou restaurar o deploy anterior. Reexecutar amostras de URLs, comparar inventário e reconciliar eventos sem reenvio de leads.

## Reproduzir

```sh
node --test scripts/publication-policy.test.mjs
node scripts/auditar-inventario.mjs snapshot.json baseline-rollout.json search-console.json http-status.json output/
```

O snapshot e as exportações são insumos de execução mantidos fora do repositório. A leitura usa apenas campos necessários e armazena o snapshot bruto em área de trabalho temporária. O CSV emitido contém classificações, métricas e identidades, sem descrições brutas.
