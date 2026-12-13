param([string]$Docx, [string]$Pdf)
$w = New-Object -ComObject Word.Application
try { $d = $w.Documents.Open((Resolve-Path $Docx).Path, $false, $true); $d.SaveAs([ref]$Pdf, [ref]17); "pages: " + $d.ComputeStatistics(2); $d.Close($false) } finally { $w.Quit() }
