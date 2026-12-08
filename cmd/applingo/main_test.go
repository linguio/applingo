package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestScanDiagnosticsDoNotReachStdout(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("USERPROFILE", filepath.Join(dir, "profiles", "current"))
	path := filepath.Join(dir, "invalid.pak")
	if err := os.WriteFile(path, []byte("invalid"), 0600); err != nil {
		t.Fatal(err)
	}
	var out, diagnostics bytes.Buffer
	cmd := command(&out, &diagnostics)
	cmd.SetArgs([]string{"extract", "--file", path})
	if err := cmd.Execute(); err == nil {
		t.Fatal("broken pack accepted")
	}
	if out.Len() != 0 || !bytes.Contains(diagnostics.Bytes(), []byte("invalid UTF-8 DataPack v5")) {
		t.Fatalf("stdout=%q stderr=%q", out.String(), diagnostics.String())
	}
}
