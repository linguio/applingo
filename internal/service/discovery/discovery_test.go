package discovery

import (
	"os"
	"path/filepath"
	"testing"
)

func TestClassify(t *testing.T) {
	if classify(1, "") != "system" || classify(0, "Security Update") != "system" || classify(0, "unrecognized") != "unknown" {
		t.Fatal("classification")
	}
}
func TestRoots(t *testing.T) {
	path := t.TempDir()
	t.Setenv("USERPROFILE", filepath.Join(path, "profiles", "current"))
	for _, name := range []string{"1.0/locales", "2.0/locales", "cache/locales"} {
		if err := os.MkdirAll(filepath.Join(path, name), 0700); err != nil {
			t.Fatal(err)
		}
	}
	roots, err := Roots(App{InstallLocation: path})
	if err != nil || len(roots) != 2 || roots[0] != filepath.Join(path, "1.0", "locales") {
		t.Fatalf("%v %v", roots, err)
	}
}
