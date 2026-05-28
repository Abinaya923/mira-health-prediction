# Starts the Flask backend with the project's virtual environment.
# Usage:   .\start-backend.ps1
Set-Location "$PSScriptRoot\backend"
& ".\venv\Scripts\python.exe" run.py
