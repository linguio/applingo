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

var positionTrayPopupAtCursor = func(*application.WebviewWindow) bool { return false }

var listenForUpgradeExit = func(func(), func() bool) {}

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
	showWindow := func() {
		window.Show()
		if window.IsMinimised() {
			window.UnMinimise()
		}
		window.Focus()
	}

	windowReady := make(chan struct{})
	var singleInstance *application.SingleInstanceOptions
	if runtime.GOOS == "windows" {
		singleInstance = &application.SingleInstanceOptions{
			UniqueID: "com.applingo.desktop",
			OnSecondInstanceLaunch: func(_ application.SecondInstanceData) {
				<-windowReady
				showWindow()
			},
		}
	}
	app = application.New(application.Options{
		Name:           "AppLingo",
		Icon:           icon,
		SingleInstance: singleInstance,
		Services:       []application.Service{application.NewService(service)},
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

		popup := app.Window.NewWithOptions(application.WebviewWindowOptions{
			URL:             "/?view=tray",
			Width:           120,
			Height:          36,
			Hidden:          true,
			Frameless:       true,
			DisableResize:   true,
			AlwaysOnTop:     true,
			HideOnFocusLost: true,
			HideOnEscape:    true,
			BackgroundType:  application.BackgroundTypeTransparent,
			Windows: application.WindowsWindow{
				HiddenOnTaskbar:                   true,
				DisableFramelessWindowDecorations: true,
			},
		})
		app.Event.On("tray:quit", func(_ *application.CustomEvent) { app.Quit() })

		tray := app.SystemTray.New()
		tray.SetIcon(icon).SetDarkModeIcon(icon)
		tray.SetTooltip("AppLingo")
		tray.OnClick(showWindow)
		tray.OnRightClick(func() {
			if !positionTrayPopupAtCursor(popup) {
				if err := tray.PositionWindow(popup, 4); err != nil {
					log.Printf("position tray menu: %v", err)
					return
				}
			}
			popup.Show().Focus()
		})
	}

	close(windowReady)
	listenForUpgradeExit(app.Quit, service.ScanRunning)

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
