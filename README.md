# Eve — robot face

A full-screen, installable Android tablet face for a robot exhibition. Tap Eve once to start the microphone; after that she listens for “Hey Eve” or “Hello Eve”. Press and hold the face to open her settings.

## Publish with GitHub Pages

1. Upload the files in this bundle to the root of a GitHub repository.
2. In **Settings → Pages**, publish from the `main` branch and `/ (root)`.
3. Open the HTTPS site in Chrome on the tablet and tap Eve once to start the microphone. Allow microphone access if asked. A browser gesture is required before the site can listen; it does not silently activate the microphone on page load. The first tap now starts listening without speaking over the microphone.
4. In Chrome, choose **⋮ → Add to Home screen** to install it. Pair the Bluetooth speaker in Android Bluetooth settings.

## Improve Android speech

Wake-word recognition is supplied by the browser and Android speech service, so it can be more sensitive to accent, network, and background noise than desktop Chrome. Use current Chrome on the tablet, open the GitHub Pages HTTPS link, keep an internet connection, and allow microphone access both for Chrome in Android app settings and for the site. In Eve’s settings, choose the closest English listening accent and tap **Run tablet voice check** for a diagnostic. Keep Chrome open in the foreground while the robot is in use.

Eve’s available speaking voices come from Android’s text-to-speech engine. To add more, open Android **Settings → Accessibility → Text-to-speech output**, choose the preferred engine, then tap **Install voice data** and download English voices. Return to Eve’s settings and tap **Refresh voices**. The exact menu names vary by Lenovo/Android version. A website cannot install system voices itself. See [Android’s voice setup help](https://support.google.com/accessibility/android/answer/6006983).

The camera preview is optional and currently does not perform face detection. Microphone and camera access require browser permission and an HTTPS site. The exhibition answers are built in; no API key is needed. Speech recognition may use the browser’s online service.
