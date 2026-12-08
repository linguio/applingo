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

func TestWindowsComponentEvidence(t *testing.T) {
	for _, tc := range []struct {
		name, key, publisher, location, command string
		want                                    bool
	}{
		{"Microsoft Edge", "Microsoft Edge", "Microsoft Corporation", `C:\Program Files (x86)\Microsoft\Edge\Application`, "setup.exe --msedge --system-level", true},
		{"Microsoft Visual Studio Code (User)", "{vscode}", "Microsoft Corporation", `C:\Users\example\AppData\Local\Programs\Microsoft VS Code`, "", false},
		{"chromium", "chromium", "Example", `C:\Apps\Chromium`, "", false},
		{"Intel package", "driver", "Intel", "", `dpinst.exe /u C:\Windows\System32\DriverStore\FileRepository\test.inf`, true},
		{"Update for x64-based Windows Systems (KB5001716)", "msi", "Microsoft Corporation", "", "", true},
		{"Windows SDK", "sdk", "Microsoft Corporation", `C:\Program Files (x86)\Windows Kits`, "", false},
	} {
		if got := isWindowsComponent(tc.name, tc.key, tc.publisher, tc.location, tc.command, `C:\Windows`, []string{`C:\Program Files (x86)`}); got != tc.want {
			t.Errorf("%s: got %v want %v", tc.name, got, tc.want)
		}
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
