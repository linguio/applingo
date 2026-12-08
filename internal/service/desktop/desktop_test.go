package desktop

import (
	"context"
	"testing"
	"time"

	"github.com/linguio/applingo/internal/service/extract"
)

func TestCanceledScanKeepsExportableResult(t *testing.T) {
	s := New(Dialogs{})
	s.scan = func(ctx context.Context, selection extract.Selection, _ func(extract.Progress)) (extract.Result, error) {
		if selection.Files[0] == "cancel" {
			<-ctx.Done()
			return extract.Result{}, ctx.Err()
		}
		return extract.Result{Rows: []extract.ComparisonRow{{Key: "147"}}}, nil
	}
	wait := func(id int, state string) {
		t.Helper()
		until := time.Now().Add(2 * time.Second)
		for time.Now().Before(until) {
			status, err := s.ScanStatus(id)
			if err != nil {
				t.Fatal(err)
			}
			if status.State == state {
				return
			}
			time.Sleep(time.Millisecond)
		}
		t.Fatalf("scan %d did not become %s", id, state)
	}
	first, err := s.StartScan(extract.Selection{Files: []string{"ok"}})
	if err != nil {
		t.Fatal(err)
	}
	wait(first, "succeeded")
	next, err := s.StartScan(extract.Selection{Files: []string{"cancel"}})
	if err != nil {
		t.Fatal(err)
	}
	s.CancelScan(next)
	s.CancelScan(next)
	wait(next, "canceled")
	old, err := s.ScanStatus(first)
	if err != nil || len(old.Result.Rows) != 1 || old.Result.Rows[0].Key != "147" {
		t.Fatalf("%v %v", old, err)
	}
	if _, err := s.SaveExport("csv", first, []int{2}); err == nil {
		t.Fatal("accepted invalid export index")
	}
}
