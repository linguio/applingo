package pathguard

import (
	"os"
	"path/filepath"
	"testing"
)

func TestPrivateProfileAndSymlinkAreRejected(t *testing.T) {
	dir := t.TempDir()
	profile := filepath.Join(dir, "profiles", "current")
	t.Setenv("USERPROFILE", profile)
	private := filepath.Join(profile, "Documents", "locales")
	if err := os.MkdirAll(private, 0700); err != nil {
		t.Fatal(err)
	}
	if err := Validate(private); err == nil {
		t.Fatal("private data path allowed")
	}
	link := filepath.Join(dir, "locales")
	if err := os.Symlink(private, link); err != nil {
		t.Skipf("symlink creation unavailable: %v", err)
	}
	if _, err := OpenDirectory(link); err == nil {
		t.Fatal("symlink allowed")
	}
}
