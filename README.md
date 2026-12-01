# VELOX Lab
Independent experimental GPS analysis. Open index.html through a static HTTP server or GitHub Pages. All imports are processed locally. No external dependencies.

## Algorithm
Raw Haversine distance, accuracy/gap filtered distance, and experimental weighted sensor fusion. Speed is assumed to be m/s and timestamps milliseconds. Stationarity requires a local window of low sensor speeds. Altitude uses a median window and 2 m hysteresis. Missing sensor speed falls back to position distance. These are experimental heuristics, not validated ground truth. Movement duration is accepted non-stationary interval duration, not a validated moving-time metric. No changes to VELOX production.

## Validation
Browser and real-track validation pending. Never commit private GPS recordings.
