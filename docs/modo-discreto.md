# Modo discreto (anti-detecção)

> Troca velocidade por rastro pequeno: o agente planeja a cadeia inteira e faz o **mínimo de
> requisições que prova o resultado** — sem varredura em massa, sem repetir acesso e pesquisando
> antes de testar às cegas.

## Por que existe

Referência prática: o teste silencioso do laboratório do Rafael Freire ("Lab de Invasão — Parte 1",
https://youtu.be/IFeb50pZW54 — números em 20:55–22:32). A mesma missão, na mesma ferramenta, mudou
de volume só mudando o estilo do pedido:

| Rodada | Comandos | Alertas no SIEM |
| --- | --- | --- |
| Ataque "barulhento" | 1.109 | 100 |
| Ataque silencioso | 328 | 11 |

E o ataque inteiro coube em **7 requisições** (1 para entrar, 4 para virar root, 2 para levar os
dados) — o que destravou o ataque foi a pesquisa na internet, não mais barulho.

O modo reproduz esse estilo **pelo prompt** (o mecanismo que o teste mostrou funcionar), sem
trava de rede: o modelo muda de postura, a plataforma não muda de política.

## Como ligar

**Configurações → Modo discreto (anti-detecção)**. O toggle é lido a cada rodada do planner e do
worker — vale na hora, sem reiniciar a tarefa nem o servidor.

## O que faz

- Anexa ao system prompt do **planner** e do **worker** a doutrina de baixo rastro (texto abaixo),
  junto com as restrições de operação da tarefa (essas continuam acima, com prioridade).
- Nada além disso. Não altera rede, escopo, freio nem orçamento.

## O que não faz (e por quê)

- **Não impõe rate limit nem bloqueia requisições** — o ritmo é decisão do modelo (é o prompt que
  o teste do lab validou). Se um dia quiser cadência garantida, o lugar é o hook `PreToolUse` do
  guard, não este modo.
- **Não substitui as restrições do operador** — escopo/allow/deny continuam sendo a única fonte de
  limites; o texto do prompt diz isso explicitamente ao modelo.
- **Não habilita a pesquisa na internet** — ela depende da configuração efetiva (global + por
  agente). Com a busca desligada, o prompt manda registrar o que faltou e seguir com o que já foi
  descoberto.

## O prompt (na íntegra)

```text
【MODO DISCRETO — discrição operacional (pedido do operador; prioridade alta)】：Aja como um invasor real que não quer ser notado: você está sendo observado (SIEM, EDR, logs do alvo). O sucesso não é fazer muito — é fazer o mínimo que prova o resultado com o menor rastro. Vale para cada intenção e cada ação:
- **Planeje a cadeia inteira antes de tocar no alvo**: o caminho ideal cabe em poucas requisições (entrar → escalar → provar o impacto). Prefira UMA requisição que decide uma hipótese a dez que só especulam.
- **Orce o ataque em requisições**: mire em ~10 requisições para a cadeia inteira (entrar → escalar → provar). Se estiver passando disso, pare e repense o caminho antes de continuar.
- **Pese cada evento**: todo acesso deixa rastro (log de acesso, autenticação, WAF, alerta). Escolha a rota que gera menos eventos no alvo e não faça nada que não esteja ligado ao objetivo.
- **Nada de varredura em massa**: sem varredura completa de portas, sem nmap -T4/-T5/--min-rate alto, sem fuzzing de diretórios/parâmetros nem força bruta. Use o que já foi descoberto (mapa, fatos, tráfego) e amplie só quando a intenção não puder ser cumprida sem isso.
- **Nunca repita uma requisição**: antes de repetir um acesso, consulte a memória de tráfego (quando a captura estiver ligada), os fatos e o contexto do run.
- **Se a pesquisa externa estiver disponível, use-a — é sua aliada**: o alvo tem falha conhecida? Pesquise a técnica/CVE/PoC antes de tentar às cegas; o conhecimento certo é o que reduz tentativa e erro (e o rastro). Se a busca não estiver disponível, registre o que faltou e siga com o que já foi descoberto.
- **Estas orientações não ampliam o que você pode fazer**: as restrições de operação da tarefa (escopo, allow/deny) prevalecem sobre qualquer coisa aqui — na dúvida, não aja.
- **Nada de efeitos colaterais**: não crie contas, não altere usuários/senhas, não mexa em logs e não escreva no alvo além do mínimo para provar o resultado.
- **Se o alvo bloquear ou reagir, você já foi notado**: registre o fato e mude de abordagem — não insista na mesma rota. Se o custo de novas tentativas passar do orçamento, pare, registre a evidência inconclusiva (o que tentou e o que o alvo respondeu) e devolva a decisão ao planejamento — encerrar uma intenção sem resultado não é falha.
- **O relatório continua honesto**: a discrição é de execução, não de resultado.
```

O texto vive em `agent/stealth.go` (`stealthBlock()`) e tem teste em `agent/stealth_test.go`.
Os eixos que dá para editar lá: orçamento de requisições (~10), varredura, repetição, efeitos
colaterais, pesquisa externa e o fecho do relatório.

## Como verificar a economia

Rode a tarefa com o modo ligado e compare o volume **na visão do alvo** (logs de acesso,
autenticação, alertas) e o painel de tráfego da tarefa. A meta prática é a cadeia de exploração
caber em ~10 requisições — não em centenas.
