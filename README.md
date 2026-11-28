# ANC Lab

An installable, offline-shell PWA for experimenting with microphone-to-headphone audio routing.

## Run it
Serve this repository over HTTPS (GitHub Pages works) and open it in Chrome on Android. Grant microphone permission, connect your headphones, choose the headset microphone if Android exposes it, then start at a very low experiment level.

## What this prototype does
- Captures a selected microphone with `getUserMedia`.
- Uses an `AudioWorklet` to invert or pass through the microphone waveform.
- Exposes conservative output gain and an input level meter.
- Requests interactive audio latency and disables browser echo cancellation, noise suppression and automatic gain when raw mode is enabled.
- Includes a service worker and web app manifest for PWA installation.

## Important limitations
This is **not real active noise cancellation**. It does not know the acoustic transfer function between headphone speaker and microphone, cannot predict incoming noise, and does not implement an adaptive filter. A polarity-inverted mic signal played through headphones is not generally the correct anti-noise waveform; latency and phase shifts can make sound louder or cause feedback.

A PWA cannot reliably keep microphone capture alive after Android suspends the browser, create persistent Android notification shade controls, guarantee simultaneous Bluetooth headset mic and headphone output, or mix with/control other apps' audio. Those features need a native Android foreground service (persistent notification with Start/Stop actions) and a low-latency native audio engine (AAudio/Oboe), with explicit Bluetooth routing and acoustic calibration. Android may switch Bluetooth profiles/codecs when the headset microphone is active, increasing latency.

## Safety
Test only in a quiet, controlled environment with closed headphones at very low volume. Stop immediately if you hear feedback, ringing, unexpected loudness, or discomfort. Do not use while driving, cycling, or where environmental awareness matters. Never assume this prototype protects hearing.

## Next engineering step
Build a native Android companion using Oboe/AAudio for audio I/O and a foreground service for background operation and notification actions. Keep this PWA as the UI/prototype while validating whether the headset exposes a usable mic and output route on the target phone.
