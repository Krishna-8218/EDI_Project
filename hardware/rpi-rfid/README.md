# AssetFlow Raspberry Pi 3 Model B+ (MFRC522) RFID Client

Client script for forwarding MFRC522 RFID tag UIDs from a Raspberry Pi 3 Model B+ to the AssetFlow backend (`POST /api/rfid/scan`).

## Files
- `rfid_client.py` — Polling loop with local card-presence duplicate suppression, HTTP error handling, and GPIO cleanup.
- `.env.example` — Template for protected local configuration.
- `requirements.txt` — Python HTTP dependency (`requests`); expects existing `mfrc522` and `RPi.GPIO` inside `~/rfid-env`.

## Quick Start on Raspberry Pi
```bash
source ~/rfid-env/bin/activate
pip install requests

mkdir -p ~/.config/assetflow
cp .env.example ~/.config/assetflow/rfid.env
nano ~/.config/assetflow/rfid.env
chmod 600 ~/.config/assetflow/rfid.env

python rfid_client.py
```
