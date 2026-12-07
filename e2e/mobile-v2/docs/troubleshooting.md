# Troubleshooting

## Port 8201 is already in use (`systemPort`)

Symptom in the worker log:

```
ERROR @wdio/runner: Error: WebDriverError: Requested systemPort #8201 is unavailable on the ADB host.
... Port 8201 is already in use on 127.0.0.1 when running "http://127.0.0.1:4723/session"
```

Cause: an `adb forward` rule for the UiAutomator2 system port is still active on the host, usually left behind by a previous run that did not clean up (crashed, killed, or interrupted with Ctrl+C). Appium cannot bind the port again.

Fix:

```bash
adb forward --remove-all
```

Then re-run the test.

### Checking what holds the port

```bash
adb forward --list
lsof -nP -iTCP:8201 -sTCP:LISTEN
```

- If `adb forward --list` shows the rule, `adb forward --remove-all` fixes it.
- If `lsof` shows a process that is not `adb`, that process holds the port. Stop it (or pick other ports) and retry.

### Caveats

- `adb forward --remove-all` removes forward rules for every connected device or emulator. Do not run it while another parallel run (`E2E_WDIO_INSTANCES > 1`) is still in progress, as it will break those sessions.
- `adb` must be on your `PATH` (Android SDK `platform-tools`).
