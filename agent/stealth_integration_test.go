package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"iter"
	"strings"
	"testing"

	"github.com/Autumn-27/artex/db"
	"github.com/Autumn-27/artex/guard"
	"github.com/Autumn-27/artex/intercept"
	"github.com/Autumn-27/norma/llm"
)

// systemCaptureProvider guarda o System de cada request que o SDK monta e
// responde uma rodada vazia (texto + fim). É o que prova que o bloco do modo
// discreto CHEGA ao prompt do planner/worker — o teste de string em
// stealth_test.go passaria mesmo se a chamada `sysBody += stealthBlock()`
// desaparecesse; este não.
type systemCaptureProvider struct {
	seen []string
}

func (p *systemCaptureProvider) Stream(_ context.Context, req llm.CompletionRequest) iter.Seq2[llm.StreamEvent, error] {
	p.seen = append(p.seen, strings.Join(req.System, "\n"))
	return func(yield func(llm.StreamEvent, error) bool) {
		if !yield(llm.StreamEvent{Type: llm.SETextDelta, Text: "ok"}, nil) {
			return
		}
		yield(llm.StreamEvent{Type: llm.SEMessageDelta, StopReason: "end_turn"}, nil)
	}
}

func (p *systemCaptureProvider) Complete(_ context.Context, req llm.CompletionRequest) (llm.Message, string, llm.Usage, error) {
	p.seen = append(p.seen, strings.Join(req.System, "\n"))
	return llm.Message{}, "end_turn", llm.Usage{}, nil
}

// stealthCaptureFixture abre o Postgres de teste (pula sem config, como o resto
// do pacote), cria uma exploração e devolve o contexto de tarefa para os runs.
func stealthCaptureFixture(t *testing.T) (*db.ExplorationStore, int64, context.Context) {
	t.Helper()
	dsn, _, err := db.DSN()
	if err != nil {
		t.Skip("no test database configured")
	}
	d, err := db.Open(dsn)
	if err != nil {
		t.Fatalf("open: %v", err)
	}
	t.Cleanup(func() { _ = d.Close() })
	expID, err := d.CreateExploration("stealth prompt fixture", "modo discreto")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = d.Exec(`DELETE FROM explorations WHERE id=$1`, expID) })
	ts := d.Exploration(expID)
	ctx := intercept.WithTaskContext(t.Context(), fmt.Sprint(expID), "test-agent", nil)
	return ts, expID, ctx
}

// TestStealthBlockReachesWorkerPrompt roda o worker de verdade contra um
// provider falso e compara o system prompt capturado com o toggle desligado e
// ligado entre rodadas.
func TestStealthBlockReachesWorkerPrompt(t *testing.T) {
	ts, expID, ctx := stealthCaptureFixture(t)
	payload := map[string]any{"summary": "provar que o bloco chega ao prompt"}
	intentID, err := ts.AddNode("intent", payload, 0, "running", "planner", nil)
	if err != nil {
		t.Fatal(err)
	}
	rawIntent, _ := json.Marshal(payload)

	on := false
	prov := &systemCaptureProvider{}
	wk := NewWorker(prov, "test-model", t.TempDir(), nil, 0, 3)
	wk.SetStealth(func() bool { return on })
	intent := &db.Node{ID: intentID, Payload: rawIntent}

	if _, _, err := wk.Execute(ctx, "test-agent", expID, nil, ts, intent, guard.New().Hooks(), nil, nil, nil); err != nil {
		t.Fatalf("worker run (off): %v", err)
	}
	if len(prov.seen) != 1 {
		t.Fatalf("requests=%d, want 1", len(prov.seen))
	}
	if strings.Contains(prov.seen[0], "MODO DISCRETO") {
		t.Fatal("bloco do modo discreto apareceu com o toggle desligado")
	}

	on = true
	if _, _, err := wk.Execute(ctx, "test-agent", expID, nil, ts, intent, guard.New().Hooks(), nil, nil, nil); err != nil {
		t.Fatalf("worker run (on): %v", err)
	}
	if len(prov.seen) != 2 {
		t.Fatalf("requests=%d, want 2", len(prov.seen))
	}
	if !strings.Contains(prov.seen[1], "MODO DISCRETO") {
		t.Fatal("bloco do modo discreto não chegou ao prompt do worker")
	}
	if strings.Contains(prov.seen[0], "MODO DISCRETO") || !strings.Contains(prov.seen[1], "~10 requisições") {
		t.Fatal("o toggle entre rodadas não se refletiu no prompt")
	}
}

// TestStealthBlockReachesPlannerPrompt faz o mesmo para o planner: o bloco
// também é anexado ao system prompt do planejador quando o modo está ligado.
func TestStealthBlockReachesPlannerPrompt(t *testing.T) {
	ts, expID, ctx := stealthCaptureFixture(t)

	on := false
	prov := &systemCaptureProvider{}
	pl := NewPlanner(prov, "test-model", t.TempDir(), nil, 0, 3)
	pl.SetStealth(func() bool { return on })

	if _, _, err := pl.Plan(ctx, expID, nil, ts, "objetivo de teste", nil, nil); err != nil {
		t.Fatalf("planner run (off): %v", err)
	}
	if len(prov.seen) != 1 || strings.Contains(prov.seen[0], "MODO DISCRETO") {
		t.Fatalf("planner com o toggle desligado não podia conter o bloco (requests=%d)", len(prov.seen))
	}

	on = true
	if _, _, err := pl.Plan(ctx, expID, nil, ts, "objetivo de teste", nil, nil); err != nil {
		t.Fatalf("planner run (on): %v", err)
	}
	if len(prov.seen) != 2 || !strings.Contains(prov.seen[1], "MODO DISCRETO") {
		t.Fatal("bloco do modo discreto não chegou ao prompt do planner")
	}
}
