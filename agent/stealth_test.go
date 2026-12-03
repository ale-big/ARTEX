package agent

import (
	"strings"
	"testing"
)

func TestStealthBlock(t *testing.T) {
	b := stealthBlock()
	for _, want := range []string{
		"MODO DISCRETO",
		"Planeje a cadeia inteira",
		"~10 requisições",
		"Nada de varredura em massa",
		"Nunca repita uma requisição",
		"Se a pesquisa externa estiver disponível",
		"prevalecem sobre qualquer coisa aqui",
		"evidência inconclusiva",
		"relatório continua honesto",
	} {
		if !strings.Contains(b, want) {
			t.Errorf("stealthBlock() não contém %q", want)
		}
	}
}

func TestStealthResolver(t *testing.T) {
	p := &Planner{}
	if p.stealthOn() {
		t.Fatal("planner: modo discreto deve iniciar desligado")
	}
	p.SetStealth(func() bool { return true })
	if !p.stealthOn() {
		t.Fatal("planner: modo discreto deveria estar ligado")
	}

	w := &Worker{}
	if w.stealthOn() {
		t.Fatal("worker: modo discreto deve iniciar desligado")
	}
	w.SetStealth(func() bool { return false })
	if w.stealthOn() {
		t.Fatal("worker: modo discreto deveria estar desligado")
	}
}
