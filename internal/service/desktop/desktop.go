package desktop

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/linguio/applingo/internal/service/discovery"
	"github.com/linguio/applingo/internal/service/export"
	"github.com/linguio/applingo/internal/service/extract"
)

type Dialogs struct {
	Root  func() (string, error)
	Files func() ([]string, error)
	Save  func(string) (string, error)
}

type Status struct {
	ID       int              `json:"id"`
	State    string           `json:"state"`
	Progress extract.Progress `json:"progress"`
	Result   extract.Result   `json:"result"`
	Error    string           `json:"error"`
}

type Service struct {
	dialogs  Dialogs
	scan     func(context.Context, extract.Selection, func(extract.Progress)) (extract.Result, error)
	mu       sync.Mutex
	current  Status
	previous Status
	cancel   context.CancelFunc
}

func New(dialogs Dialogs) *Service { return &Service{dialogs: dialogs, scan: extract.Scan} }

func (*Service) ListApps(all bool) ([]discovery.App, error) {
	return discovery.List(context.Background(), all)
}
func (s *Service) ResourceRoots(id string) ([]string, error) {
	apps, err := s.ListApps(true)
	if err != nil {
		return nil, err
	}
	for _, app := range apps {
		if app.ID == id {
			return discovery.Roots(app)
		}
	}
	return nil, errors.New("application not found")
}
func (s *Service) PickRoot() (string, error)    { return s.dialogs.Root() }
func (s *Service) PickFiles() ([]string, error) { return s.dialogs.Files() }

func (s *Service) StartScan(selection extract.Selection) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.current.State == "running" {
		return 0, errors.New("scan already running")
	}
	if len(selection.Roots)+len(selection.Files) == 0 {
		return 0, errors.New("confirm at least one resource path")
	}
	ctx, cancel := context.WithCancel(context.Background())
	s.cancel = cancel
	id := s.current.ID + 1
	s.current = Status{ID: id, State: "running"}
	go func() {
		result, err := s.scan(ctx, selection, func(progress extract.Progress) {
			s.mu.Lock()
			s.current.Progress = progress
			s.mu.Unlock()
		})
		s.mu.Lock()
		defer s.mu.Unlock()
		defer cancel()
		switch {
		case ctx.Err() != nil:
			s.current.State = "canceled"
		case err != nil:
			s.current.State = "failed"
			s.current.Error = err.Error()
			s.current.Result.Diagnostics = result.Diagnostics
		default:
			s.current.State = "succeeded"
			s.current.Result = result
			s.previous = s.current
		}
	}()
	return id, nil
}

func (s *Service) ScanStatus(id int) (Status, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if id > 0 && s.current.ID == id {
		return s.current, nil
	}
	if id > 0 && s.previous.ID == id {
		return s.previous, nil
	}
	return Status{}, errors.New("scan not found")
}

func (s *Service) ScanRunning() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.current.State == "running"
}

func (s *Service) CancelScan(id int) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.current.ID == id && s.current.State == "running" {
		s.cancel()
	}
}

func (s *Service) SaveExport(format string, id int, indices []int) (string, error) {
	if format != "csv" && format != "jsonl" {
		return "", errors.New("unsupported export format")
	}
	status, err := s.ScanStatus(id)
	if err != nil || status.State != "succeeded" {
		return "", errors.New("completed scan not found")
	}
	rows := status.Result.Rows
	if indices != nil {
		rows = make([]extract.ComparisonRow, 0, len(indices))
		for _, index := range indices {
			if index < 0 || index >= len(status.Result.Rows) {
				return "", fmt.Errorf("invalid export row %d", index)
			}
			rows = append(rows, status.Result.Rows[index])
		}
	}
	path, err := s.dialogs.Save(format)
	if err != nil || path == "" {
		return "", err
	}
	if !strings.EqualFold(filepath.Ext(path), "."+format) {
		return "", fmt.Errorf("choose a filename ending in .%s", format)
	}
	temp, err := os.CreateTemp(filepath.Dir(path), ".applingo-export-*")
	if err != nil {
		return "", err
	}
	defer os.Remove(temp.Name())
	err = export.Write(temp, format, rows)
	closeErr := temp.Close()
	if err != nil {
		return "", err
	}
	if closeErr != nil {
		return "", closeErr
	}
	if err := os.Rename(temp.Name(), path); err != nil {
		return "", err
	}
	return path, nil
}
