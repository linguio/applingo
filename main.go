package main

import (
	"embed"
	"log"
	"runtime"

	"github.com/linguio/applingo/internal/service/desktop"
	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

//go:embed frontend/dist
var frontend embed.FS

//go:embed assets/applingo-windows-1024.png
var appIcon []byte

//go:embed assets/applingo-windows.ico
var windowsIcon []byte

func main() {
	icon := appIcon
	if runtime.GOOS == "windows" {
		icon = windowsIcon
	}

	var app *application.App
	var window *application.WebviewWindow
	service := desktop.New(desktop.Dialogs{
		Root: func() (string, error) {
			return app.Dialog.OpenFile().AttachToWindow(window).CanChooseFiles(false).
				CanChooseDirectories(true).PromptForSingleSelection()
		},
		Files: func() ([]string, error) {
			return app.Dialog.OpenFile().AttachToWindow(window).CanChooseFiles(true).
				AddFilter("Chromium DataPack", "*.pak").PromptForMultipleSelection()
		},
		Save: func(format string) (string, error) {
			return app.Dialog.SaveFile().AttachToWindow(window).SetFilename("applingo."+format).
				AddFilter(format, "*."+format).PromptForSingleSelection()
		},
	})
	app = application.New(application.Options{
		Name:     "AppLingo",
		Icon:     icon,
		Services: []application.Service{application.NewService(service)},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(frontend),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	window = app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:  "AppLingo",
		Width:  900,
		Height: 600,
		URL:    "/",
	})

	if runtime.GOOS == "windows" {
		window.RegisterHook(events.Common.WindowClosing, func(event *application.WindowEvent) {
			event.Cancel()
			window.Hide()
		})

		showWindow := func() {
			window.Show()
			if window.IsMinimised() {
				window.UnMinimise()
			}
			window.Focus()
		}

		menu := app.NewMenu()
		menu.Add("打开 AppLingo").OnClick(func(_ *application.Context) { showWindow() })
		menu.Add("退出 AppLingo").OnClick(func(_ *application.Context) { app.Quit() })

		tray := app.SystemTray.New()
		tray.SetIcon(icon).SetDarkModeIcon(icon)
		tray.SetTooltip("AppLingo")
		tray.SetMenu(menu)
		tray.OnClick(showWindow)
	}

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
