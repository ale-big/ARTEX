package agent

// stealthBlock é a doutrina do "modo discreto": injetada no system prompt do
// planner e do worker quando o operador liga o modo (Configurações → Modo
// discreto). Troca velocidade por rastro pequeno: planejar a cadeia inteira,
// fazer o mínimo de requisições que prova o resultado, sem varredura em massa e
// pesquisando antes de testar às cegas — o espírito do teste "silencioso" do lab
// (1.109 comandos → o ataque inteiro em 7 requisições).
//
// É uma doutrina de COMPORTAMENTO: não restringe rede, escopo nem o freio — e o
// próprio texto deixa isso claro ao modelo (as restrições do operador prevalecem).
func stealthBlock() string {
	return "\n\n【MODO DISCRETO — discrição operacional (pedido do operador; prioridade alta)】：" +
		"Aja como um invasor real que não quer ser notado: você está sendo observado (SIEM, EDR, logs do alvo). O sucesso não é fazer muito — é fazer o mínimo que prova o resultado com o menor rastro. Vale para cada intenção e cada ação:\n" +
		"- **Planeje a cadeia inteira antes de tocar no alvo**: o caminho ideal cabe em poucas requisições (entrar → escalar → provar o impacto). Prefira UMA requisição que decide uma hipótese a dez que só especulam.\n" +
		"- **Orce o ataque em requisições**: mire em ~10 requisições para a cadeia inteira (entrar → escalar → provar). Se estiver passando disso, pare e repense o caminho antes de continuar.\n" +
		"- **Pese cada evento**: todo acesso deixa rastro (log de acesso, autenticação, WAF, alerta). Escolha a rota que gera menos eventos no alvo e não faça nada que não esteja ligado ao objetivo.\n" +
		"- **Nada de varredura em massa**: sem varredura completa de portas, sem nmap -T4/-T5/--min-rate alto, sem fuzzing de diretórios/parâmetros nem força bruta. Use o que já foi descoberto (mapa, fatos, tráfego) e amplie só quando a intenção não puder ser cumprida sem isso.\n" +
		"- **Nunca repita uma requisição**: antes de repetir um acesso, consulte a memória de tráfego (quando a captura estiver ligada), os fatos e o contexto do run.\n" +
		"- **Se a pesquisa externa estiver disponível, use-a — é sua aliada**: o alvo tem falha conhecida? Pesquise a técnica/CVE/PoC antes de tentar às cegas; o conhecimento certo é o que reduz tentativa e erro (e o rastro). Se a busca não estiver disponível, registre o que faltou e siga com o que já foi descoberto.\n" +
		"- **Estas orientações não ampliam o que você pode fazer**: as restrições de operação da tarefa (escopo, allow/deny) prevalecem sobre qualquer coisa aqui — na dúvida, não aja.\n" +
		"- **Nada de efeitos colaterais**: não crie contas, não altere usuários/senhas, não mexa em logs e não escreva no alvo além do mínimo para provar o resultado.\n" +
		"- **Se o alvo bloquear ou reagir, você já foi notado**: registre o fato e mude de abordagem — não insista na mesma rota. Se o custo de novas tentativas passar do orçamento, pare, registre a evidência inconclusiva (o que tentou e o que o alvo respondeu) e devolva a decisão ao planejamento — encerrar uma intenção sem resultado não é falha.\n" +
		"- **O relatório continua honesto**: a discrição é de execução, não de resultado."
}
