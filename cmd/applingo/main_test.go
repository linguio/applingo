package main

import (
	"bytes"
	"encoding/binary"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/linguio/applingo/internal/service/desktop"
	"github.com/linguio/applingo/internal/service/extract"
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

func TestCLIAndDesktopExportTheSameComparison(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("USERPROFILE", filepath.Join(dir, "profiles", "current"))
	root := filepath.Join(dir, "locales")
	if err := os.Mkdir(root, 0700); err != nil {
		t.Fatal(err)
	}
	for name, value := range map[string]string{"zh-CN": "书签栏", "en-US": "Bookmarks bar", "ja": "ブックマーク バー", "fr": "Autre langue"} {
		pack := make([]byte, 24)
		binary.LittleEndian.PutUint32(pack, 5)
		pack[4] = 1
		binary.LittleEndian.PutUint16(pack[8:], 1)
		binary.LittleEndian.PutUint16(pack[12:], 147)
		binary.LittleEndian.PutUint32(pack[14:], uint32(len(pack)))
		pack = append(pack, value...)
		binary.LittleEndian.PutUint32(pack[20:], uint32(len(pack)))
		if err := os.WriteFile(filepath.Join(root, name+".pak"), pack, 0600); err != nil {
			t.Fatal(err)
		}
	}
	service := desktop.New(desktop.Dialogs{Save: func(format string) (string, error) {
		return filepath.Join(dir, "gui."+format), nil
	}})
	id, err := service.StartScan(extract.Selection{Roots: []string{root}})
	if err != nil {
		t.Fatal(err)
	}
	deadline := time.Now().Add(3 * time.Second)
	for {
		status, err := service.ScanStatus(id)
		if err != nil || status.State == "failed" || time.Now().After(deadline) {
			t.Fatalf("scan did not complete: %+v %v", status, err)
		}
		if status.State == "succeeded" {
			if len(status.Result.Rows) != 1 || len(status.Result.Rows[0].Sources) != 3 {
				t.Fatalf("unexpected desktop rows: %+v", status.Result.Rows)
			}
			break
		}
		time.Sleep(time.Millisecond)
	}
	for _, format := range []string{"csv", "jsonl"} {
		var cli bytes.Buffer
		cmd := command(&cli, &bytes.Buffer{})
		cmd.SetArgs([]string{"extract", "--root", root, "--format", format})
		if err := cmd.Execute(); err != nil {
			t.Fatal(err)
		}
		path, err := service.SaveExport(format, id, nil)
		if err != nil {
			t.Fatal(err)
		}
		gui, err := os.ReadFile(path)
		if err != nil || !bytes.Equal(cli.Bytes(), gui) || !bytes.Contains(gui, []byte("ブックマーク バー")) {
			t.Fatalf("%s mismatch: CLI %q, desktop %q, error %v", format, cli.Bytes(), gui, err)
		}
	}
}
