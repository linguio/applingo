package main

import (
	"math"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/w32"
)

func init() {
	positionTrayPopupAtCursor = func(popup *application.WebviewWindow) bool {
		x, y, ok := w32.GetCursorPos()
		if !ok {
			return false
		}
		screen := application.ScreenNearestPhysicalPoint(application.Point{X: x, Y: y})
		if screen == nil {
			return false
		}

		work := screen.PhysicalWorkArea
		bounds := popup.Bounds()
		scale := float64(screen.ScaleFactor)
		width := int(math.Round(float64(bounds.Width) * scale))
		height := int(math.Round(float64(bounds.Height) * scale))
		if width <= 0 || height <= 0 {
			return false
		}
		gap := int(math.Round(4 * scale))
		left := x + gap
		if left+width > work.X+work.Width {
			left = x - width - gap
		}
		top := y - height - gap
		if top < work.Y {
			top = y + gap
		}
		popup.SetPhysicalBounds(application.Rect{
			X:      max(work.X, min(left, work.X+work.Width-width)),
			Y:      max(work.Y, min(top, work.Y+work.Height-height)),
			Width:  width,
			Height: height,
		})
		return true
	}
}
