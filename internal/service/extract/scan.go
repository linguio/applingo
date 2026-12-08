package extract

import (
	"context"
	"errors"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"github.com/linguio/applingo/internal/service/pathguard"
)

type Row struct {
	Language string `json:"language"`
	Key      string `json:"key"`
	Text     string `json:"text"`
	Source   string `json:"source"`
}
type Diagnostic struct {
	Source  string `json:"source"`
	Message string `json:"message"`
}
type Selection struct {
	Roots           []string `json:"roots"`
	Files           []string `json:"files"`
	InstallLocation string   `json:"installLocation"`
}
type Progress struct {
	FilesDone  int `json:"filesDone"`
	FilesTotal int `json:"filesTotal"`
	RowsFound  int `json:"rowsFound"`
}
type Result struct {
	Rows        []ComparisonRow `json:"rows"`
	Diagnostics []Diagnostic    `json:"diagnostics"`
}

var tag = regexp.MustCompile("^[a-zA-Z]{2,3}(-[a-zA-Z]{4})?(-([a-zA-Z]{2}|[0-9]{3}))?$")

func languageOf(path string) string {
	name := strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))
	if !tag.MatchString(name) {
		return "unknown"
	}
	parts := strings.Split(strings.ToLower(name), "-")
	for i := 1; i < len(parts); i++ {
		if len(parts[i]) == 4 {
			parts[i] = strings.ToUpper(parts[i][:1]) + parts[i][1:]
		} else {
			parts[i] = strings.ToUpper(parts[i])
		}
	}
	return strings.Join(parts, "-")
}

func Scan(ctx context.Context, selection Selection, report func(Progress)) (Result, error) {
	result := Result{Rows: []ComparisonRow{}, Diagnostics: []Diagnostic{}}
	var raw []Row
	diagnose := func(path string, err error) {
		result.Diagnostics = append(result.Diagnostics, Diagnostic{path, err.Error()})
	}
	paths := map[string]string{}
	add := func(path string) {
		if strings.EqualFold(filepath.Ext(path), ".pak") {
			paths[strings.ToLower(path)] = path
		}
	}
	for _, path := range selection.Files {
		if err := ctx.Err(); err != nil {
			return result, err
		}
		if !strings.EqualFold(filepath.Ext(path), ".pak") {
			diagnose(path, errors.New("only .pak files are supported"))
			continue
		}
		add(filepath.Clean(path))
	}
	for _, path := range selection.Roots {
		if err := ctx.Err(); err != nil {
			return result, err
		}
		path = filepath.Clean(path)
		if !strings.EqualFold(filepath.Base(path), "locales") || strings.EqualFold(path, filepath.Clean(selection.InstallLocation)) {
			diagnose(path, errors.New("choose a locales directory or individual .pak files"))
			continue
		}
		dir, err := pathguard.OpenDirectory(path)
		if err != nil {
			diagnose(path, err)
			continue
		}
		entries, err := dir.ReadDir(-1)
		dir.Close()
		if err != nil {
			diagnose(path, err)
			continue
		}
		for _, entry := range entries {
			if !entry.IsDir() {
				add(filepath.Join(path, entry.Name()))
			}
		}
	}
	ordered := make([]string, 0, len(paths))
	for _, path := range paths {
		ordered = append(ordered, path)
	}
	sort.Slice(ordered, func(i, j int) bool { return strings.ToLower(ordered[i]) < strings.ToLower(ordered[j]) })
	progress := Progress{FilesTotal: len(ordered)}
	emit := func() {
		if report != nil {
			report(progress)
		}
	}
	emit()
	succeeded := 0
	for _, path := range ordered {
		if err := ctx.Err(); err != nil {
			return result, err
		}
		rows, err := readPack(path)
		if err != nil {
			diagnose(path, err)
		}
		if rows != nil && (err == nil || len(rows) > 0) {
			succeeded++
			raw = append(raw, rows...)
		}
		progress.FilesDone++
		progress.RowsFound = len(raw)
		emit()
	}
	if err := ctx.Err(); err != nil {
		return result, err
	}
	if succeeded == 0 {
		return result, errors.New("no readable localization packs in the confirmed selection")
	}
	var comparisonDiagnostics []Diagnostic
	result.Rows, comparisonDiagnostics = Compare(raw)
	if err := ctx.Err(); err != nil {
		return Result{}, err
	}
	result.Diagnostics = append(result.Diagnostics, comparisonDiagnostics...)
	progress.RowsFound = len(result.Rows)
	emit()
	return result, nil
}

func readPack(path string) ([]Row, error) {
	path, err := pathguard.Canonical(path)
	if err != nil {
		return nil, err
	}
	root, err := os.OpenRoot(filepath.Dir(path))
	if err != nil {
		return nil, err
	}
	defer root.Close()
	f, err := root.Open(filepath.Base(path))
	if err != nil {
		return nil, err
	}
	defer f.Close()
	path, err = pathguard.OpenedPath(f, path)
	if err != nil {
		return nil, err
	}
	info, err := f.Stat()
	if err != nil {
		return nil, err
	}
	const limit = 16 << 20
	if !info.Mode().IsRegular() || info.Size() > limit {
		return nil, errors.New("not a supported regular resource file")
	}
	bytes, err := io.ReadAll(io.LimitReader(f, limit+1))
	if err != nil {
		return nil, err
	}
	if len(bytes) > limit {
		return nil, errors.New("resource file exceeds 16 MiB")
	}
	return parsePack(bytes, languageOf(path), path)
}
