"use client";

import * as React from "react";

import { CpuIcon, EyeOffIcon, FlaskConicalIcon, KeyboardIcon, RadioTowerIcon, SearchIcon, ShieldAlertIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { CHAT_SEND_MODE_OPTIONS, type ChatSendMode, setChatSendMode, useChatSendMode } from "@/lib/chat-send-mode";
import type { Settings } from "@/lib/types";

import { UpdateCard } from "./_components/update-card";

export default function SystemSettingsPage() {
  const [trafficCapture, setTrafficCapture] = React.useState(false);
  const [agentTrafficBinding, setAgentTrafficBinding] = React.useState(false);
  const [webSearch, setWebSearch] = React.useState(false);
  const [backend, setBackend] = React.useState("ddgs");
  const [braveKeySet, setBraveKeySet] = React.useState(false);
  const [braveKeyInput, setBraveKeyInput] = React.useState("");
  const [tavilyKeySet, setTavilyKeySet] = React.useState(false);
  const [tavilyKeyInput, setTavilyKeyInput] = React.useState("");
  const [savingTavilyKey, setSavingTavilyKey] = React.useState(false);
  const [proxyInput, setProxyInput] = React.useState("");
  const [savingProxy, setSavingProxy] = React.useState(false);
  const [globalProxyInput, setGlobalProxyInput] = React.useState("");
  const [savingGlobalProxy, setSavingGlobalProxy] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [savingKey, setSavingKey] = React.useState(false);
  const [pyInterp, setPyInterp] = React.useState("");
  const [workers, setWorkers] = React.useState("3");
  const [savingWorkers, setSavingWorkers] = React.useState(false);
  // 操作约束注入范围(默认都开)。
  const [injectPlanner, setInjectPlanner] = React.useState(true);
  const [injectWorker, setInjectWorker] = React.useState(true);
  // 实验功能:noa 上下文压缩(默认关)。
  const [noaCompaction, setNoaCompaction] = React.useState(false);
  // 模式 discreto (anti-detecção): doutrina de baixo rastro no planner/worker.
  const [stealthMode, setStealthMode] = React.useState(false);
  // 纯前端偏好：不走 /api/settings，直接读写 localStorage。
  const sendMode = useChatSendMode();

  const apply = React.useCallback((s: Settings) => {
    setTrafficCapture(!!s.traffic_capture);
    setAgentTrafficBinding(!!s.agent_traffic_binding);
    setWebSearch(!!s.web_search_enabled);
    setBackend(s.web_search_backend || "ddgs");
    setBraveKeySet(!!s.brave_key_set);
    setTavilyKeySet(!!s.tavily_key_set);
    setProxyInput(s.web_search_proxy ?? "");
    setGlobalProxyInput(s.global_proxy ?? "");
    setPyInterp(s.python_interpreter ?? "");
    setWorkers(String(s.workers ?? 3));
    setInjectPlanner(s.constraints_inject_planner !== false);
    setInjectWorker(s.constraints_inject_worker !== false);
    setNoaCompaction(!!s.noa_compaction);
    setStealthMode(!!s.stealth_mode);
  }, []);

  const saveWorkers = () => {
    const n = Number(workers);
    if (!Number.isInteger(n) || n <= 0) {
      toast.error("O número de concorrência deve ser um inteiro maior que 0");
      return;
    }
    setSavingWorkers(true);
    api
      .setSettings({ workers: n })
      .then((s) => {
        apply(s);
        toast.success("Número de work agents concorrentes salvo (vale para tarefas iniciadas depois)");
      })
      .catch((e) => toast.error("Falha ao salvar: " + (e as Error).message))
      .finally(() => setSavingWorkers(false));
  };

  const savePython = () => {
    setSaving(true);
    api
      .setSettings({ python_interpreter: pyInterp.trim() })
      .then((s) => {
        apply(s);
        toast.success("Configuração do interpretador Python salva");
      })
      .catch((e) => toast.error("Falha ao salvar: " + (e as Error).message))
      .finally(() => setSaving(false));
  };
  const detectPython = () => {
    setSaving(true);
    api
      .detectPython()
      .then((r) => setPyInterp(r.python_interpreter))
      .catch(() => undefined)
      .finally(() => setSaving(false));
  };

  React.useEffect(() => {
    api
      .settings()
      .then(apply)
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, [apply]);

  const toggleTraffic = (v: boolean) => {
    setTrafficCapture(v); // optimistic
    setSaving(true);
    api
      .setSettings({ traffic_capture: v })
      .then(apply)
      .catch(() => setTrafficCapture(!v)) // revert on failure
      .finally(() => setSaving(false));
  };

  const toggleInjectPlanner = (v: boolean) => {
    setInjectPlanner(v); // optimistic
    api
      .setSettings({ constraints_inject_planner: v })
      .then(apply)
      .catch(() => setInjectPlanner(!v)); // revert on failure
  };

  const toggleAgentTrafficBinding = (v: boolean) => {
    setAgentTrafficBinding(v);
    setSaving(true);
    api
      .setSettings({ agent_traffic_binding: v })
      .then((s) => {
        apply(s);
        toast.success(v ? "Vínculo automático de tráfego do Agent ativado" : "Vínculo automático de tráfego do Agent desativado");
      })
      .catch((e) => {
        setAgentTrafficBinding(!v);
        toast.error(`Falha ao salvar: ${(e as Error).message}`);
      })
      .finally(() => setSaving(false));
  };

  const toggleInjectWorker = (v: boolean) => {
    setInjectWorker(v); // optimistic
    api
      .setSettings({ constraints_inject_worker: v })
      .then(apply)
      .catch(() => setInjectWorker(!v)); // revert on failure
  };

  const toggleNoaCompaction = (v: boolean) => {
    setNoaCompaction(v); // optimistic
    api
      .setSettings({ noa_compaction: v })
      .then((s) => {
        apply(s);
        toast.success(v ? "Compressão de contexto noa ativada (vale para execuções iniciadas depois)" : "Compressão de contexto noa desativada (volta à compressão interna)");
      })
      .catch((e) => {
        setNoaCompaction(!v); // revert on failure
        toast.error(`Falha ao salvar: ${(e as Error).message}`);
      });
  };

  const toggleStealthMode = (v: boolean) => {
    setStealthMode(v); // otimista
    api
      .setSettings({ stealth_mode: v })
      .then((s) => {
        apply(s);
        toast.success(
          v
            ? "Modo discreto ativado (planner e worker seguem a doutrina de baixo rastro nas próximas rodadas)"
            : "Modo discreto desativado",
        );
      })
      .catch((e) => {
        setStealthMode(!v); // volta em caso de falha
        toast.error(`Falha ao salvar: ${(e as Error).message}`);
      });
  };

  // Persist a web-search patch (enable and/or backend). Optimistic with refetch.
  const saveWebSearch = (patch: Partial<Settings>) => {
    setSaving(true);
    api
      .setSettings(patch)
      .then((s) => {
        apply(s);
        toast.success("Configuração de busca na web salva");
      })
      .catch((e) => {
        toast.error("Falha ao salvar: " + (e as Error).message);
        api
          .settings()
          .then(apply)
          .catch(() => undefined);
      })
      .finally(() => setSaving(false));
  };

  const saveBraveKey = () => {
    setSavingKey(true);
    api
      .setSettings({ brave_search_api_key: braveKeyInput })
      .then((s) => {
        apply(s);
        setBraveKeyInput("");
        toast.success("Salvo Brave API Key");
      })
      .catch((e) => toast.error("Falha ao salvar: " + (e as Error).message))
      .finally(() => setSavingKey(false));
  };

  const saveTavilyKey = () => {
    setSavingTavilyKey(true);
    api
      .setSettings({ tavily_search_api_key: tavilyKeyInput })
      .then((s) => {
        apply(s);
        setTavilyKeyInput("");
        toast.success("Salvo Tavily API Key");
      })
      .catch((e) => toast.error("Falha ao salvar: " + (e as Error).message))
      .finally(() => setSavingTavilyKey(false));
  };

  const saveProxy = () => {
    setSavingProxy(true);
    api
      .setSettings({ web_search_proxy: proxyInput.trim() })
      .then((s) => {
        apply(s);
        toast.success(proxyInput.trim() ? "Proxy de saída salvo" : "Proxy de saída removido (passou a conexão direta)");
      })
      .catch((e) => toast.error("Falha ao salvar: " + (e as Error).message))
      .finally(() => setSavingProxy(false));
  };

  const saveGlobalProxy = () => {
    setSavingGlobalProxy(true);
    api
      .setSettings({ global_proxy: globalProxyInput.trim() })
      .then((s) => {
        apply(s);
        toast.success(globalProxyInput.trim() ? "Proxy global salvo" : "Proxy global removido (passou a conexão direta)");
      })
      .catch((e) => toast.error("Falha ao salvar: " + (e as Error).message))
      .finally(() => setSavingGlobalProxy(false));
  };

  // Run a real "test" search ("test") against the CURRENT form values (backend +
  // proxy + entered key), falling back to saved values server-side. Toasts result.
  const runTest = () => {
    setTesting(true);
    api
      .testWebSearch({
        web_search_backend: backend,
        web_search_proxy: proxyInput.trim(),
        brave_search_api_key: braveKeyInput,
        tavily_search_api_key: tavilyKeyInput,
      })
      .then((r) => {
        if (r.ok) toast.success(`Teste de busca bem-sucedido · ${r.backend} retornou ${r.count} resultados`);
        else toast.error("Falha no teste de busca: " + (r.error || "erro desconhecido"));
      })
      .catch((e) => toast.error("Falha no teste de busca: " + (e as Error).message))
      .finally(() => setTesting(false));
  };

  // brave-free selected but no key stored and none being entered → tool stays off.
  const braveNeedsKey = webSearch && backend === "brave-free" && !braveKeySet;

  return (
    <div className="flex flex-1 flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Configuração do sistema</h1>
        <p className="text-muted-foreground text-sm">Interruptores globais de runtime</p>
      </div>

      {/* Colunas em vez de grid: o card de busca na web é várias vezes mais alto que os demais e
          sua altura varia conforme o backend escolhido (a entrada de key de brave/tavily é
          renderização condicional). O grid esticaria todos à altura do mais alto, deixando muito
          espaço vazio ao lado; colunas preenchem equilibrando pela altura do conteúdo. O espaço
          entre cards vem de mb, não de gap — em layout de colunas o column-gap só cuida do espaço
          entre colunas; o espaço entre linhas cada filho dá o seu. */}
      <div className="columns-1 gap-4 md:gap-6 lg:columns-2">
        <UpdateCard />

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RadioTowerIcon className="size-4" />
              Captura de tráfego
            </CardTitle>
            <CardDescription>
              Quando ativado, todo o tráfego HTTP de todos os Agents é gravado por completo pelo proxy de gravação, e o Agent recebe as tools traffic_search / traffic_get
              e a configuração de proxy (o prompt inclui a descrição do proxy).
              <br />
              Desativado (padrão), nenhum tráfego é gravado: o Agent{" "}
              <b>não</b> recebe a configuração de proxy nem as tools de tráfego, e o prompt <b>não inclui</b> nada sobre proxy. Ao alternar, o Agent é reconstruído na hora.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <Label htmlFor="traffic-capture" className="text-sm font-normal text-muted-foreground">
              {trafficCapture ? "Ativado · gravando tráfego e injetando proxy" : "Desativado · sem gravação, sem injeção de proxy"}
            </Label>
            <Switch
              id="traffic-capture"
              checked={trafficCapture}
              disabled={!loaded || saving}
              onCheckedChange={toggleTraffic}
            />
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RadioTowerIcon className="size-4" />
              Agent Vínculo automático de tráfego
            </CardTitle>
            <CardDescription id="agent-traffic-binding-description">
              Desativado por padrão. Quando ativado, o Agent de report disparado ao registrar uma vulnerabilidade confere as requests/responses HTTP existentes e associa o tráfego correspondente antes de escrever o report.{" "}
              <b>Consultar os pacotes e as chamadas de tool extras aumentam o consumo de tokens.</b>
              <br />
              Em TCP, sem captura ou sem tráfego correspondente, o report continua normal. Este switch não afeta a captura de tráfego, o vínculo manual nem a consulta das evidências já salvas. Vale para o próximo Agent;
              ao desativar, novos vínculos automáticos são recusados de imediato.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <Label htmlFor="agent-traffic-binding" className="text-sm font-normal text-muted-foreground">
              {agentTrafficBinding ? "Ativado · aumenta o consumo de tokens" : "Desativado · vínculo manual continua possível"}
            </Label>
            <Switch
              id="agent-traffic-binding"
              aria-describedby="agent-traffic-binding-description"
              checked={agentTrafficBinding}
              disabled={!loaded || saving}
              onCheckedChange={toggleAgentTrafficBinding}
            />
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RadioTowerIcon className="size-4" />
              Proxy global
            </CardTitle>
            <CardDescription>
              O <b>tráfego-alvo</b> de todos os Agents sai por este proxy (esconde o IP de origem / usa jump host). Suporta <b>http / https / socks5</b>, com autenticação{" "}
              <code>user:pass</code>. Vazio = conexão direta.
              <br />
              Com a <b>captura de tráfego</b> ativada, ele atua como <b>upstream</b> do proxy de gravação (o tráfego continua gravado por completo e depois sai por este proxy); com a captura desativada, é injetado direto no
              bash / WebFetch do Agent. Independente do proxy de busca na web e do proxy do LLM.
              <br />
              <b>Dica</b>: com a <b>captura desativada</b>, o socks5 depende do suporte de cada ferramenta de linha de comando a <code>ALL_PROXY</code> (o curl
              funciona, algumas ferramentas podem ignorar); se você usa socks5 na maior parte, ative a captura de tráfego — por esse caminho o MITM
              disca ele mesmo, as ferramentas não percebem e funciona de forma estável.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Label htmlFor="global-proxy" className="text-sm font-normal text-muted-foreground">
              Endereço do proxy
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="global-proxy"
                autoComplete="off"
                placeholder="socks5://user:pass@host:1080 ou http://host:port (vazio=conexão direta)"
                value={globalProxyInput}
                disabled={!loaded || savingGlobalProxy}
                onChange={(e) => setGlobalProxyInput(e.target.value)}
              />
              <Button type="button" onClick={saveGlobalProxy} disabled={!loaded || savingGlobalProxy}>
                Salvar
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              {globalProxyInput.trim() ? "Configurado · todo o tráfego-alvo sai por este proxy" : "Não configurado · tráfego-alvo sai por conexão direta"}
            </p>
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlertIcon className="size-4" />
              Injeção de restrições de operação
            </CardTitle>
            <CardDescription>
              Quando ativado, as <b>restrições de operação</b> de cada tarefa (itens allow/deny mantidos em "Restrições de operação" na visão geral da tarefa) são embutidas no
              system prompt do Agent correspondente, para delimitar a fronteira de exploração (ex.: "testar só a porta atual", "proibir brute force").
              <br />
              Dá para controlar a injeção no <b>planner</b> e no <b>worker</b> separadamente
              ; ambos ativos por padrão. Alternar vale na hora (lido no próximo ciclo), sem reconstruir o Agent. Ao desativar, o Agent deixa de ver as restrições.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="inject-planner" className="text-sm font-normal text-muted-foreground">
                Injetar no planner (planner){injectPlanner ? " · Ativado" : " · Desativado"}
              </Label>
              <Switch
                id="inject-planner"
                checked={injectPlanner}
                disabled={!loaded}
                onCheckedChange={toggleInjectPlanner}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="inject-worker" className="text-sm font-normal text-muted-foreground">
                Injetar no worker (worker){injectWorker ? " · Ativado" : " · Desativado"}
              </Label>
              <Switch
                id="inject-worker"
                checked={injectWorker}
                disabled={!loaded}
                onCheckedChange={toggleInjectWorker}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <EyeOffIcon className="size-4" />
              Modo discreto (anti-detecção)
            </CardTitle>
            <CardDescription>
              Anexa ao <b>planner</b> e ao <b>worker</b> a doutrina de baixo rastro: planejar a cadeia inteira antes de tocar no alvo, fazer o <b>mínimo de requisições</b> que prova o resultado,
              evitar varredura em massa, força bruta e repetição de acesso e <b>pesquisar a falha</b> antes de testar às cegas (quando a busca estiver disponível).
              <br />
              É <b>comportamento do agente</b>: não altera rede, escopo nem o freio. Vale para as próximas rodadas (o prompt é remontado a cada ciclo), sem reiniciar.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <Label htmlFor="stealth-mode" className="text-sm font-normal text-muted-foreground">
              Modo discreto{stealthMode ? " · Ativado" : " · Desativado"}
            </Label>
            <Switch id="stealth-mode" checked={stealthMode} disabled={!loaded} onCheckedChange={toggleStealthMode} />
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FlaskConicalIcon className="size-4" />
              Recursos experimentais
            </CardTitle>
            <CardDescription>
              Mecanismos ainda em validação, desativados por padrão. Podem mudar o comportamento do Agent ou afetar a estabilidade; ative só depois de entender o impacto.
              <br />
              <b>Compressão de contexto noa</b>: o modelo comprime ativamente o histórico longo de conversa (norma v0.4.0). Quando ativada, os quatro tipos de Agent da plataforma (
              <b>planner / worker / Agent principal / conversa</b>) passam a usar o noa para gerir o contexto, no lugar da compressão interna,
              e o original comprimido é arquivado no diretório de trabalho da tarefa para auditoria. Alternar vale na hora (para execuções iniciadas depois), sem reconstruir o Agent;
              ao desativar, a compressão interna volta de imediato.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <Label htmlFor="noa-compaction" className="text-sm font-normal text-muted-foreground">
              Compressão de contexto noa{noaCompaction ? " · Ativado" : " · Desativado"}
            </Label>
            <Switch
              id="noa-compaction"
              checked={noaCompaction}
              disabled={!loaded}
              onCheckedChange={toggleNoaCompaction}
            />
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <SearchIcon className="size-4" />
              Busca na web
            </CardTitle>
            <CardDescription>
              Este é o <b>interruptor geral + configuração de fonte</b> da busca na web. Só depois de ativá-lo é possível escolher, <b>na configuração de cada Agent</b>, se habilita o{" "}
              <b>web_search</b> (retorna só título/link/resumo, não busca o corpo; o corpo fica por conta do WebFetch). A busca na web <b>não passa</b>{" "}
              pelo proxy de gravação e é independente da captura de tráfego.
              <br />
              Fontes possíveis: <b>DuckDuckGo (ddgs)</b> (sem Key), <b>Brave (versão gratuita)</b> (requer Brave API Key),{" "}
              <b>Tavily</b> (requer Tavily API Key) ou <b>DeepSeek</b> (reutiliza a configuração de LLM atual). Com o interruptor geral desligado, o
              switch de busca na web de cada Agent fica indisponível.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="web-search" className="text-sm font-normal text-muted-foreground">
                {webSearch ? "Interruptor geral ativado · dá para habilitar em cada Agent separadamente" : "Desativado · os Agents não podem habilitar a busca na web"}
              </Label>
              <Switch
                id="web-search"
                checked={webSearch}
                disabled={!loaded || saving}
                onCheckedChange={(v) => {
                  setWebSearch(v); // optimistic
                  saveWebSearch({ web_search_enabled: v });
                }}
              />
            </div>

            {webSearch && (
              <div className="flex items-center justify-between gap-4">
                <Label className="text-sm font-normal text-muted-foreground">Fonte de busca</Label>
                <Select
                  value={backend}
                  disabled={!loaded || saving}
                  onValueChange={(v) => {
                    setBackend(v); // optimistic
                    saveWebSearch({ web_search_backend: v });
                  }}
                >
                  <SelectTrigger className="w-48 shrink-0">
                    <SelectValue placeholder="Selecionar fonte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ddgs">DuckDuckGo (ddgs · gratuito, sem Key)</SelectItem>
                    <SelectItem value="brave-free">Brave (versão gratuita · requer Key)</SelectItem>
                    <SelectItem value="tavily">Tavily (requer Key)</SelectItem>
                    <SelectItem value="deepseek">DeepSeek (oficial)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
           )}

            {webSearch && backend === "deepseek" && (
              <div className="border-border/60 bg-muted/30 flex flex-col gap-2 rounded-md border p-3">
                <p className="text-sm font-medium">DeepSeek busca na web oficial</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Esta fonte reutiliza direto a <b>configuração de LLM ativa no momento</b>. Por isso{" "}
                  <b>só suporta modelos oficiais da DeepSeek</b>, e essa configuração <b>precisa usar o protocolo anthropic</b>
                  — o endpoint de protocolo OpenAI da DeepSeek não suporta busca no servidor. Ao trocar a configuração de LLM, esta fonte pode parar de funcionar.
                </p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Diferente das outras fontes, a busca é <b>executada no servidor da DeepSeek</b>: cada busca consome uma chamada de modelo a mais (gera custo de
                  tokens), a request de busca <b>não passa pelo proxy de saída acima</b> e <b>não entra no registro de tráfego</b>; o resultado traz <b>só título e link</b>
                  (sem resumo), e o corpo, quando necessário, é buscado pelo WebFetch.
                </p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Cabe a você confirmar se as condições acima são atendidas; o sistema não bloqueia. Use o botão "Testar busca" abaixo para rodar uma vez e validar.
                </p>
              </div>
           )}

            {webSearch && backend === "brave-free" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="brave-key" className="text-sm font-normal text-muted-foreground">
                  Brave Search API Key
                  {braveKeySet && <span className="ml-2 text-xs text-emerald-500">Configurado</span>}
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="brave-key"
                    type="password"
                    autoComplete="off"
                    placeholder={braveKeySet ? "Configurado (vazio não altera)" : "Informe Brave API Key"}
                    value={braveKeyInput}
                    disabled={!loaded || savingKey}
                    onChange={(e) => setBraveKeyInput(e.target.value)}
                  />
                  <Button
                    type="button"
                    onClick={saveBraveKey}
                    disabled={!loaded || savingKey || braveKeyInput.trim() === ""}
                  >
                    Salvar
                  </Button>
                </div>
                {braveNeedsKey && (
                  <p className="text-xs text-amber-500">
                    Brave selecionado, mas ainda sem Key —— antes de salvar a Key, a tool de busca não é habilitada.
                  </p>
               )}
                <p className="text-muted-foreground text-xs">
                  A versão gratuita dá cerca de 2,000 buscas/mês. Acesse https://brave.com/search/api/ para obter a Key.
                </p>
              </div>
           )}

            {webSearch && backend === "tavily" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="tavily-key" className="text-sm font-normal text-muted-foreground">
                  Tavily Search API Key
                  {tavilyKeySet && <span className="ml-2 text-xs text-emerald-500">Configurado</span>}
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="tavily-key"
                    type="password"
                    autoComplete="off"
                    placeholder={tavilyKeySet ? "Configurado (vazio não altera)" : "Informe Tavily API Key (tvly-…)"}
                    value={tavilyKeyInput}
                    disabled={!loaded || savingTavilyKey}
                    onChange={(e) => setTavilyKeyInput(e.target.value)}
                  />
                  <Button
                    type="button"
                    onClick={saveTavilyKey}
                    disabled={!loaded || savingTavilyKey || tavilyKeyInput.trim() === ""}
                  >
                    Salvar
                  </Button>
                </div>
                {webSearch && backend === "tavily" && !tavilyKeySet && (
                  <p className="text-xs text-amber-500">
                    Tavily selecionado, mas ainda sem Key —— antes de salvar a Key, a tool de busca não é habilitada.
                  </p>
               )}
                <p className="text-muted-foreground text-xs">Acesse https://tavily.com para registrar e obter a API Key.</p>
              </div>
           )}

            {webSearch && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="ws-proxy" className="text-sm font-normal text-muted-foreground">
                  Proxy de saída (opcional)
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="ws-proxy"
                    autoComplete="off"
                    placeholder="http://host:port ou socks5://host:port (vazio=conexão direta)"
                    value={proxyInput}
                    disabled={!loaded || savingProxy}
                    onChange={(e) => setProxyInput(e.target.value)}
                  />
                  <Button type="button" onClick={saveProxy} disabled={!loaded || savingProxy}>
                    Salvar
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs">
                  Proxy de saída independente, só para acessar os endpoints de busca (VPN/SOCKS etc.). Não tem relação com o proxy MITM que grava tráfego; usado para acessar quando a rede direta não funciona.
                </p>
              </div>
           )}

            {webSearch && (
              <div className="flex items-center justify-between gap-4 border-t pt-4">
                <p className="text-muted-foreground text-xs">
                  Faz uma busca real por 'test' com a configuração atual (fonte + proxy + Key) para validar se funciona.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={runTest}
                  disabled={!loaded || testing}
                  className="shrink-0"
                >
                  {testing ? "Testando…" : "Testar busca"}
                </Button>
              </div>
           )}
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RadioTowerIcon className="size-4" />
              Script personalizado · Interpretador Python
            </CardTitle>
            <CardDescription>
              As tools personalizadas do tipo <b>script</b> usam este interpretador para rodar Python. Na inicialização há detecção automática (python3 primeiro); aqui dá para informar à mão o caminho absoluto de um venv /
              versão específica; vazio = detecção automática em tempo de execução.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Input
                className="font-mono text-sm"
                placeholder="/usr/bin/python3 (vazio=detecção automática)"
                value={pyInterp}
                disabled={!loaded || saving}
                onChange={(e) => setPyInterp(e.target.value)}
              />
              <Button variant="outline" onClick={detectPython} disabled={!loaded || saving}>
                Redetectar
              </Button>
              <Button onClick={savePython} disabled={!loaded || saving}>
                Salvar
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CpuIcon className="size-4" />
              Concorrência · nº de Work Agents
            </CardTitle>
            <CardDescription>
              Número de work agents rodando em paralelo por tarefa (padrão 3). Quanto maior, mais sondagem concorrente e maior o consumo. A mudança{" "}
              <b>vale para tarefas iniciadas depois</b>; tarefas em execução não são afetadas.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                className="w-32 font-mono text-sm"
                placeholder="3"
                value={workers}
                disabled={!loaded || savingWorkers}
                onChange={(e) => setWorkers(e.target.value)}
              />
              <Button onClick={saveWorkers} disabled={!loaded || savingWorkers}>
                Salvar
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-4 break-inside-avoid md:mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyboardIcon className="size-4" />
              Tecla de envio do input de conversa
            </CardTitle>
            <CardDescription>
              A página de conversa e o input do Agent principal no detalhe da tarefa compartilham esta configuração; a escolha vale na hora, sem salvar.
              <br />
              Esta preferência <b>fica só neste navegador</b>, não sincroniza com a conta; ao trocar de navegador ou limpar os dados do site, é preciso configurar de novo.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <Label htmlFor="chat-send-mode" className="text-sm font-normal text-muted-foreground">
              Modo de envio
            </Label>
            <Select value={sendMode} onValueChange={(v) => setChatSendMode(v as ChatSendMode)}>
              <SelectTrigger id="chat-send-mode" className="w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHAT_SEND_MODE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
               ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>
    </div>
 );
}
