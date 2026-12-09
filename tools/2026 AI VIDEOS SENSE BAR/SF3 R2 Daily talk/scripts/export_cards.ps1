param([string]$Pptx, [string]$Pdf, [string]$PngDir)
# Re-save the deck with embedded fonts (Comic Relief is not on school PCs), export PDF and one PNG per slide.
$app = New-Object -ComObject PowerPoint.Application
try {
  $p = $app.Presentations.Open($Pptx, $false, $false, $false)
  $p.SaveAs($Pptx, 24, -1)          # ppSaveAsOpenXMLPresentation, EmbedTrueTypeFonts = msoTrue
  "slides=" + $p.Slides.Count
  $p.SaveAs($Pdf, 32)               # ppSaveAsPDF
  New-Item -ItemType Directory -Force $PngDir | Out-Null
  foreach ($s in $p.Slides) { $s.Export((Join-Path $PngDir ("p{0:D2}.png" -f $s.SlideIndex)), "PNG", 1600, 1131) }
  $p.Close()
} finally { $app.Quit() }
