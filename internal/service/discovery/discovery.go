package discovery

import (
	"os"
	"path/filepath"
	"sort"
	"strings"

	"github.com/linguio/applingo/internal/service/pathguard"
)

type App struct {
	ID              string `json:"id"`
	Name            string `json:"name"`
	Version         string `json:"version"`
	Publisher       string `json:"publisher"`
	InstallLocation string `json:"installLocation"`
	Classification  string `json:"classification"`
}

func classify(system uint64, release string) string {
	switch strings.ToLower(strings.TrimSpace(release)) {
	case "update", "security update", "hotfix", "update rollup", "service pack":
		return "system"
	}
	if system == 1 {
		return "system"
	}
	return "unknown"
}

func Roots(app App) ([]string, error) {
	roots := []string{}
	if !filepath.IsAbs(app.InstallLocation) {
		return roots, nil
	}
	location := filepath.Clean(app.InstallLocation)
	if filepath.Dir(location) == location {
		return roots, nil
	}
	dir, err := pathguard.OpenDirectory(location)
	if os.IsNotExist(err) {
		return roots, nil
	}
	if err != nil {
		return roots, err
	}
	defer dir.Close()
	entries, err := dir.ReadDir(-1)
	if err != nil {
		return roots, err
	}
	return resourceRoots(location, entries), nil
}

func resourceRoots(location string, entries []os.DirEntry) []string {
	roots := []string{}
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		path := filepath.Join(location, entry.Name())
		if strings.EqualFold(entry.Name(), "locales") {
			if pathguard.Validate(path) == nil {
				roots = append(roots, path)
			}
			continue
		}
		if strings.Trim(entry.Name(), "0123456789.") != "" || !strings.Contains(entry.Name(), ".") {
			continue
		}
		path = filepath.Join(path, "locales")
		if info, err := os.Lstat(path); err == nil && info.IsDir() && pathguard.Validate(path) == nil {
			roots = append(roots, path)
		}
	}
	sort.Strings(roots)
	return roots
}
