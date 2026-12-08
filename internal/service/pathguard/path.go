package pathguard

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

func Validate(path string) error {
	volume := filepath.VolumeName(path)
	if !filepath.IsAbs(path) || (volume != "" && (len(volume) != 2 || volume[1] != ':')) || strings.Contains(path[len(volume):], ":") {
		return errors.New("select a local absolute path")
	}
	profile := os.Getenv("USERPROFILE")
	profiles := ""
	if profile != "" {
		profiles = filepath.Dir(profile)
	}
	programs := filepath.Join(profile, "AppData", "Local", "Programs")
	for _, folder := range []string{profiles, os.Getenv("PUBLIC"), os.Getenv("ProgramData")} {
		if folder != "" && containsPath(folder, path) && !(folder == profiles && containsPath(programs, path)) {
			return errors.New("user and shared data paths are outside the scan scope")
		}
	}
	for component := path; ; component = filepath.Dir(component) {
		info, err := os.Lstat(component)
		if err != nil {
			return err
		}
		if isLink(component, info) {
			return fmt.Errorf("reparse or symbolic link rejected: %s", component)
		}
		if filepath.Dir(component) == component {
			break
		}
	}
	return nil
}

func OpenDirectory(path string) (*os.File, error) {
	path, err := Canonical(path)
	if err != nil {
		return nil, err
	}
	root, err := os.OpenRoot(path)
	if err != nil {
		return nil, err
	}
	defer root.Close()
	dir, err := root.Open(".")
	if err != nil {
		return nil, err
	}
	if _, err = OpenedPath(dir, path); err != nil {
		dir.Close()
		return nil, err
	}
	return dir, nil
}

func Canonical(path string) (string, error) {
	if err := Validate(path); err != nil {
		return "", err
	}
	resolved, err := filepath.EvalSymlinks(path)
	if err != nil {
		return "", err
	}
	if err := Validate(path); err != nil {
		return "", err
	}
	return resolved, Validate(resolved)
}

func containsPath(root, path string) bool {
	rel, err := filepath.Rel(strings.ToLower(root), strings.ToLower(path))
	return err == nil && rel != ".." && !strings.HasPrefix(rel, ".."+string(filepath.Separator))
}
